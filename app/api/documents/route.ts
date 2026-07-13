import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { documents, applications, companies } from '@/db/schema';
import { eq, and, desc, asc, ilike, sql } from 'drizzle-orm';
import { writeFile, mkdir } from 'fs/promises';
import { join, extname } from 'path';
import { existsSync } from 'fs';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

const STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

// 1. GET: Fetch user documents with stats
export async function GET(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const searchParams = request.nextUrl.searchParams;
    
    const search = searchParams.get('q')?.trim() || '';
    const sort = searchParams.get('sort') || 'recently_updated';
    const type = searchParams.get('type') || 'all'; // all, resume, cover_letter, other
    const folder = searchParams.get('folder') || '';

    // Base query conditions
    const conditions = [eq(documents.userId, userId)];

    if (search) {
      conditions.push(ilike(documents.name, `%${search}%`));
    }

    if (type !== 'all') {
      conditions.push(eq(documents.type, type as 'resume' | 'cover_letter' | 'other'));
    }

    if (folder) {
      conditions.push(eq(documents.folder, folder));
    }

    // Determine sorting
    let orderByClause = desc(documents.uploadedAt);
    if (sort === 'name_asc') {
      orderByClause = asc(documents.name);
    } else if (sort === 'name_desc') {
      orderByClause = desc(documents.name);
    } else if (sort === 'size_asc') {
      orderByClause = asc(documents.sizeBytes);
    } else if (sort === 'size_desc') {
      orderByClause = desc(documents.sizeBytes);
    }

    // Fetch documents with application/company names and logos
    const docs = await db
      .select({
        id: documents.id,
        userId: documents.userId,
        applicationId: documents.applicationId,
        companyId: documents.companyId,
        name: documents.name,
        type: documents.type,
        folder: documents.folder,
        isDefault: documents.isDefault,
        storageKey: documents.storageKey,
        sizeBytes: documents.sizeBytes,
        mimeType: documents.mimeType,
        tags: documents.tags,
        description: documents.description,
        uploadedAt: documents.uploadedAt,
        updatedAt: documents.updatedAt,
        companyName: sql<string | null>`coalesce(${companies.name}, ${applications.companyName})`,
        companyLogoUrl: companies.logoUrl,
        applicationRole: applications.role,
      })
      .from(documents)
      .leftJoin(applications, eq(documents.applicationId, applications.id))
      .leftJoin(companies, eq(documents.companyId, companies.id))
      .where(and(...conditions))
      .orderBy(orderByClause);

    // Fetch ALL user documents for global statistics
    const allUserDocs = await db
      .select({
        type: documents.type,
        sizeBytes: documents.sizeBytes,
        folder: documents.folder,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .where(eq(documents.userId, userId));

    // Calculate statistics
    const stats = {
      total: allUserDocs.length,
      resumes: allUserDocs.filter((d) => d.type === 'resume').length,
      coverLetters: allUserDocs.filter((d) => d.type === 'cover_letter').length,
      other: allUserDocs.filter((d) => d.type === 'other').length,
      storageUsedBytes: allUserDocs.reduce((acc, d) => acc + d.sizeBytes, 0),
      storageLimitBytes: STORAGE_LIMIT_BYTES,
      // Calculate unique folders
      foldersCount: new Set(allUserDocs.map((d) => d.folder)).size,
      foldersList: Array.from(new Set(allUserDocs.map((d) => d.folder))).filter((f) => f !== 'General'),
    };

    return NextResponse.json({ documents: docs, stats });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}

// 2. POST: Upload a document
export async function POST(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const formData = await request.formData();

    const file = formData.get('file') as File | null;
    const type = formData.get('type') as 'resume' | 'cover_letter' | 'other' | null;
    const folder = (formData.get('folder') as string) || 'General';
    const applicationId = (formData.get('applicationId') as string) || null;
    const companyId = (formData.get('companyId') as string) || null;
    const tagsString = (formData.get('tags') as string) || '';
    const description = (formData.get('description') as string) || null;
    const isDefault = formData.get('isDefault') === 'true';

    // Validations
    if (!file) {
      return NextResponse.json({ message: 'No file uploaded' }, { status: 400 });
    }

    if (!type) {
      return NextResponse.json({ message: 'Document type is required' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { message: `File size exceeds the maximum limit of 10MB (${(file.size / (1024 * 1024)).toFixed(1)}MB)` },
        { status: 400 }
      );
    }

    // Check storage quota
    const [storageQuery] = await db
      .select({ totalUsed: sql<number>`sum(${documents.sizeBytes})` })
      .from(documents)
      .where(eq(documents.userId, userId));

    const totalUsedBytes = Number(storageQuery?.totalUsed || 0);
    if (totalUsedBytes + file.size > STORAGE_LIMIT_BYTES) {
      return NextResponse.json(
        { message: 'Storage quota exceeded. Max storage limit is 1GB.' },
        { status: 400 }
      );
    }

    // Process file tags
    const tags = tagsString
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    // Save file on disk under public/uploads
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadsDir = join(process.cwd(), 'public', 'uploads');
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    const uuid = crypto.randomUUID();
    const fileExt = extname(file.name);
    const storageKey = `${uuid}${fileExt}`;
    const filePath = join(uploadsDir, storageKey);

    await writeFile(filePath, buffer);

    // If we are uploading a default resume, clear any existing default resume
    if (isDefault && type === 'resume') {
      await db
        .update(documents)
        .set({ isDefault: false })
        .where(and(eq(documents.userId, userId), eq(documents.type, 'resume')));
    }

    const [newDoc] = await db
      .insert(documents)
      .values({
        userId,
        applicationId: applicationId || null,
        companyId: companyId || null,
        name: file.name,
        type,
        folder: folder.trim() || 'General',
        isDefault: type === 'resume' ? isDefault : false,
        storageKey,
        sizeBytes: file.size,
        mimeType: file.type || 'application/octet-stream',
        tags,
        description: description?.trim() || null,
      })
      .returning();

    return NextResponse.json(newDoc, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
