import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { getAdmin } from "@/lib/auth";
import { MEDIA_PATH, isStorageConfigured, mediaTypes } from "@/lib/media/config";

const answer = (error: string, status: number) => Response.json({ error }, { status });

/**
 * Gives a signed-in admin the right to send one file straight to Vercel Blob:
 * one exact path, one type, a maximum size and fifteen minutes.
 */
export async function POST(request: Request): Promise<Response> {
  if (!(await getAdmin())) return answer("Not signed in", 401);
  if (!isStorageConfigured()) return answer("File storage is not connected", 503);

  let body: HandleUploadPresignedBody;
  try {
    body = await request.json();
  } catch {
    return answer("Invalid request", 400);
  }
  // Nothing calls back: the file is checked when it is added to the site.
  if (body?.type !== "blob.generate-presigned-url") return answer("Invalid request", 400);
  const match = MEDIA_PATH.exec(body.payload?.pathname ?? "");
  if (!match) return answer("Invalid file name", 400);

  const { type, max } = mediaTypes[match[2] as keyof typeof mediaTypes];
  const limits = { allowedContentTypes: [type], maximumSizeInBytes: max, validUntil: Date.now() + 15 * 60_000 };
  try {
    return Response.json(
      await handleUploadPresigned({
        body,
        request,
        // Only used to verify call-backs, which are refused above.
        webhookPublicKey: "unused",
        getSignedToken: async (pathname) => ({
          token: await issueSignedToken({ pathname, operations: ["put"], ...limits }),
          urlOptions: { access: "public", addRandomSuffix: false, allowOverwrite: false, ...limits },
        }),
      }),
    );
  } catch (error) {
    console.error("Upload authorization failed:", error instanceof Error ? error.message : error);
    return answer("Upload refused", 502);
  }
}
