import type { Database } from "@/lib/supabase/database.types";

export type MediaProviderName = Database["public"]["Enums"]["media_provider"];

/** The columns of a `media` row needed to locate a file. */
export type MediaLocation = Pick<
  Database["public"]["Tables"]["media"]["Row"],
  "provider" | "bucket" | "path" | "external_url"
>;

export interface StoredObject {
  bucket: string;
  path: string;
}

export interface UploadInput extends StoredObject {
  file: Blob | ArrayBuffer | Uint8Array;
  contentType: string;
  /** Replace an existing object at the same path. Defaults to false. */
  upsert?: boolean;
}

export interface SignedUpload extends StoredObject {
  /** URL the browser uploads to directly. */
  url: string;
  /** Provider-specific token, when the provider needs one alongside the URL. */
  token?: string;
}

/**
 * What the app needs from an object store. Supabase Storage is the first
 * implementation; an S3/R2 one can be added without touching content, because
 * content only ever stores `media:<id>` (see CMS_PLAN.md "Portability").
 */
export interface StorageProvider {
  readonly name: MediaProviderName;
  publicUrl(object: StoredObject): string;
  upload(input: UploadInput): Promise<StoredObject>;
  remove(objects: StoredObject[]): Promise<void>;
  createSignedUploadUrl(object: StoredObject): Promise<SignedUpload>;
}
