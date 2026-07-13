import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { documents } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export const dynamic = 'force-dynamic';

// 1. PATCH: Update document metadata (folder, description, tags, isDefault)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();
    const { folder, description, tags, isDefault } = body;

    // Check if the document exists and belongs to the user
    const [doc] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, userId)));

    if (!doc) {
      return NextResponse.json({ message: 'Document not found' }, { status: 404 });
    }

    // Build update object
    const updateData: Partial<typeof documents.$inferInsert> = {};

    if (folder !== undefined) {
      updateData.folder = folder.trim() || 'General';
    }

    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }

    if (tags !== undefined && Array.isArray(tags)) {
      updateData.tags = tags.map((t) => t.trim()).filter((t) => t.length > 0);
    }

    if (isDefault !== undefined && doc.type === 'resume') {
      updateData.isDefault = !!isDefault;
    }

    if (updateData.isDefault && doc.type === 'resume') {
      // Unset previous default resumes
      await db
        .update(documents)
        .set({ isDefault: false })
        .where(and(eq(documents.userId, userId), eq(documents.type, 'resume')));
    }

    const [updated] = await db
      .update(documents)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(and(eq(documents.id, id), eq(documents.userId, userId)))
      .returning();

    return NextResponse.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}

// 2. DELETE: Remove document record and file from disk
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // Check if the document exists and belongs to the user
    const [doc] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, userId)));

    if (!doc) {
      return NextResponse.json({ message: 'Document not found' }, { status: 404 });
    }

    // Delete the file from the local filesystem
    const filePath = join(process.cwd(), 'public', 'uploads', doc.storageKey);
    if (existsSync(filePath)) {
      try {
        await unlink(filePath);
      } catch (err) {
        console.error(`Failed to delete file from disk: ${filePath}`, err);
      }
    }

    // Delete the document record from the database
    await db
      .delete(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, userId)));

    return NextResponse.json({ message: 'Document deleted successfully' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
