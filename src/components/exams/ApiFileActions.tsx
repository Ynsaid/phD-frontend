import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Download,
  Eye,
  ExternalLink,
  FileText,
  LoaderCircle,
  RefreshCw,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { storageApi } from "@/api/storage.api";

import type { ApiExamFile, ApiFileAccessLink } from "@/api/types";

// ==========================================
// TYPES
// ==========================================

interface ApiFileActionsProps {
  file: ApiExamFile;
}

interface PreviewState {
  url: string;
  expiresAt: number;
}

// ==========================================
// URL VALIDATION
// ==========================================

function validateFileLink(response: ApiFileAccessLink): string {
  const url = new URL(response.url);

  if (url.protocol !== "https:") {
    throw new Error("Invalid file URL");
  }

  return url.href;
}

// ==========================================
// COMPONENT
// ==========================================

export default function ApiFileActions({ file }: ApiFileActionsProps) {
  const { t } = useTranslation();

  const [preview, setPreview] = useState<PreviewState | null>(null);

  const [previewLoading, setPreviewLoading] = useState(false);

  const [downloadLoading, setDownloadLoading] = useState(false);

  const [previewError, setPreviewError] = useState(false);

  const [downloadError, setDownloadError] = useState(false);

  const [expired, setExpired] = useState(false);

  const previewController = useRef<AbortController | null>(null);

  const downloadController = useRef<AbortController | null>(null);

  // ==========================================
  // CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      previewController.current?.abort();
      downloadController.current?.abort();

      previewController.current = null;
      downloadController.current = null;
    };
  }, []);

  // ==========================================
  // URL EXPIRATION
  // ==========================================

  useEffect(() => {
    if (!preview) return;

    const remaining = Math.max(0, preview.expiresAt - Date.now());

    const timer = window.setTimeout(() => {
      setPreview(null);
      setExpired(true);
    }, remaining);

    return () => {
      window.clearTimeout(timer);
    };
  }, [preview]);

  // ==========================================
  // PREVIEW
  // ==========================================
  const [previewOpen, setPreviewOpen] = useState(false);
  const handlePreview = async () => {
    if (previewController.current) return;
    setPreviewOpen(true);
    const controller = new AbortController();

    previewController.current = controller;

    setPreviewLoading(true);
    setPreviewError(false);
    setExpired(false);
    setPreview(null);

    const requestedAt = Date.now();

    try {
      const response = await storageApi.getPreviewUrl(
        file.id,
        controller.signal,
      );

      if (
        controller.signal.aborted ||
        previewController.current !== controller
      ) {
        return;
      }

      const url = validateFileLink(response);

      if (!Number.isFinite(response.expiresIn) || response.expiresIn <= 0) {
        throw new Error("Invalid expiration");
      }

      const expiresAt = requestedAt + response.expiresIn * 1000;

      if (expiresAt <= Date.now()) {
        setExpired(true);
        return;
      }

      setPreview({
        url,
        expiresAt,
      });
    } catch {
      if (!controller.signal.aborted) {
        setPreviewError(true);
      }
    } finally {
      if (previewController.current === controller) {
        previewController.current = null;
        setPreviewLoading(false);
      }
    }
  };

  // ==========================================
  // CLOSE PREVIEW
  // ==========================================

  const handleClosePreview = () => {
    previewController.current?.abort();
    previewController.current = null;

    setPreviewOpen(false);
    setPreview(null);
    setExpired(false);
    setPreviewError(false);
    setPreviewLoading(false);
  };

  // ==========================================
  // DOWNLOAD
  // ==========================================

  const handleDownload = async () => {
    if (downloadController.current) return;

    const controller = new AbortController();

    downloadController.current = controller;

    setDownloadLoading(true);
    setDownloadError(false);

    try {
      const response = await storageApi.getDownloadUrl(
        file.id,
        controller.signal,
      );

      if (
        controller.signal.aborted ||
        downloadController.current !== controller
      ) {
        return;
      }

      const url = validateFileLink(response);

      const link = document.createElement("a");

      link.href = url;
      link.rel = "noopener noreferrer";
      link.referrerPolicy = "no-referrer";

      document.body.appendChild(link);

      link.click();

      link.remove();
    } catch {
      if (!controller.signal.aborted) {
        setDownloadError(true);
      }
    } finally {
      if (downloadController.current === controller) {
        downloadController.current = null;
        setDownloadLoading(false);
      }
    }
  };

  // ==========================================
  // FILE METADATA
  // ==========================================

  const sizeMB = (file.sizeBytes / (1024 * 1024)).toFixed(2);

  const fileLabel =
    file.kind === "SOLUTION" ? t("exam.solution") : t("viewer.paper");

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* File information */}

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-red-500/10 text-red-600 dark:text-red-400">
            <FileText className="size-6" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold">{fileLabel}</p>

            <p className="mt-1 break-all text-sm text-muted-foreground">
              {file.originalName}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>PDF</span>

              <span aria-hidden>·</span>

              <span>{sizeMB} MB</span>

              {file.pageCount !== null && (
                <>
                  <span aria-hidden>·</span>

                  <span>
                    {t("exam.pages", {
                      count: file.pageCount,
                    })}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons */}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={handlePreview}
            disabled={previewLoading}
          >
            <Eye className="size-4" />

            {t("exam.preview")}
          </Button>

          <Button
            type="button"
            onClick={handleDownload}
            disabled={downloadLoading}
          >
            {downloadLoading ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}

            {file.kind === "SOLUTION"
              ? t("exam.downloadSolution")
              : t("exam.downloadPdf")}
          </Button>
        </div>

        {/* Preview error */}

        {previewError && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/5 p-3"
          >
            <p className="text-sm text-red-600 dark:text-red-400">
              {t("viewer.error.failed.title")}
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={handlePreview}
            >
              <RefreshCw className="size-4" />

              {t("common.retry")}
            </Button>
          </div>
        )}

        {/* Download error */}

        {downloadError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t("download.failed.title")}
          </p>
        )}

        {/* Expired preview */}

        {expired && (
          <div className="rounded-lg border bg-muted/50 p-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePreview}
            >
              <RefreshCw className="size-4" />

              {t("common.retry")}
            </Button>
          </div>
        )}
      </div>

      {/* PDF viewer */}

      <Dialog
        open={previewOpen}
        onOpenChange={(open) => {
          if (!open) handleClosePreview();
        }}
      >
        <DialogContent className="flex h-[90dvh] w-[95vw] max-w-6xl flex-col gap-4 overflow-hidden p-4 sm:max-w-6xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-5 text-red-500" />

              {fileLabel}
            </DialogTitle>

            <DialogDescription className="break-all">
              {file.originalName}
            </DialogDescription>
          </DialogHeader>

          {/* Loading */}

          {previewLoading && (
            <div
              role="status"
              className="flex flex-1 items-center justify-center"
            >
              <LoaderCircle className="size-8 animate-spin text-primary" />

              <span className="sr-only">{t("exam.preview")}</span>
            </div>
          )}

          {/* Error or expired link */}

          {(previewError || expired) && !previewLoading && (
            <div
              role="alert"
              className="flex flex-1 flex-col items-center justify-center gap-4"
            >
              <FileText className="size-12 text-muted-foreground" />

              <p className="text-sm text-muted-foreground">
                {t("viewer.error.failed.title")}
              </p>

              <Button type="button" variant="outline" onClick={handlePreview}>
                <RefreshCw className="size-4" />

                {t("common.retry")}
              </Button>
            </div>
          )}

          {/* PDF Preview */}

          {preview && !previewLoading && (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2">
                <span className="text-sm font-medium">PDF · {sizeMB} MB</span>

                <Button asChild variant="ghost" size="sm">
                  <a
                    href={preview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                  >
                    <ExternalLink className="size-4" />

                    {t("viewer.newTab")}
                  </a>
                </Button>
              </div>

              <iframe
                key={preview.url}
                src={preview.url}
                title={t("viewer.iframeTitle", {
                  title: file.originalName,
                })}
                referrerPolicy="no-referrer"
                className="min-h-0 w-full flex-1 border-0 bg-muted"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
