import { supabase } from "@/lib/supabase";
import { invokeEdgeFn } from "./edge";
import type { DocumentsRegisterRequest, DocumentsRegisterResponse } from "@/types/edge.types";

const BUCKET = "student-documents";

/**
 * Upload a file to Supabase Storage, then register it in the documents table
 * via the Edge Function (which enforces auth + audit logging).
 */
export async function uploadDocument(
  applicationId: string,
  documentType: DocumentsRegisterRequest["document_type"],
  file: File,
): Promise<DocumentsRegisterResponse> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  // Build a unique storage path: userId/applicationId/docType/filename
  const ext = file.name.split(".").pop() ?? "bin";
  const filePath = `${session.user.id}/${applicationId}/${documentType}/${Date.now()}.${ext}`;

  // 1. Upload to storage
  const { error: uploadErr } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, { upsert: true, contentType: file.type });
  if (uploadErr) throw uploadErr;

  // 2. Register in documents table via Edge Function
  return invokeEdgeFn<DocumentsRegisterRequest, DocumentsRegisterResponse>(
    "documents-register",
    {
      application_id: applicationId,
      document_type: documentType,
      file_path: filePath,
      file_name: file.name,
      file_size_bytes: file.size,
      mime_type: file.type,
    },
  );
}

/** Get a signed URL for a document (60 min expiry) */
export async function getDocumentUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 3600);
  if (error) throw error;
  return data.signedUrl;
}

/** Load all documents for an application */
export async function loadDocuments(applicationId: string) {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("application_id", applicationId)
    .order("uploaded_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
