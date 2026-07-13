import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { documents } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { createReadStream } from 'fs';
import { join } from 'path';
import { existsSync, statSync } from 'fs';

export const dynamic = 'force-dynamic';

// GET: Securely stream file for download
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return new Response('Unauthorized', { status: 401 });
    }

    const userId = session.user.id;

    // Check if the document exists and belongs to the user
    const [doc] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, userId)));

    if (!doc) {
      return new Response('Document not found', { status: 404 });
    }

    const filePath = join(process.cwd(), 'public', 'uploads', doc.storageKey);
    if (!existsSync(filePath)) {
      return new Response('File not found on disk', { status: 404 });
    }

    const fileStat = statSync(filePath);
    
    // Create node read stream and wrap in a Web ReadableStream
    const fileStream = createReadStream(filePath);
    const webStream = new ReadableStream({
      start(controller) {
        fileStream.on('data', (chunk) => controller.enqueue(chunk));
        fileStream.on('end', () => controller.close());
        fileStream.on('error', (err) => controller.error(err));
      },
      cancel() {
        fileStream.destroy();
      }
    });

    const safeFilename = encodeURIComponent(doc.name);

    return new NextResponse(webStream, {
      headers: {
        'Content-Type': doc.mimeType || 'application/octet-stream',
        'Content-Length': fileStat.size.toString(),
        'Content-Disposition': `attachment; filename*=UTF-8''${safeFilename}`,
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return new Response(message, { status: 500 });
  }
}
