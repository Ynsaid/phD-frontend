import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  Archive,
  CircleCheck,
  FileText,
  Files,
  RefreshCw,
  ExternalLink,
  FileQuestion,
  LoaderCircle,
  WifiOff,
  Flag,
  Download,
  Users,
  HardDrive,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { ApiExamStatus } from "@/api/types";
import { api, ApiError } from "@/api/client";
import { useAdminAuth } from "@/admin/AdminAuth";
import { useAdminOverview } from "@/hooks/queries/useAdminOverview";
import { useOpenReportCount } from "@/hooks/queries/useReports";
import { useReportsCopy } from "@/admin/reports-copy";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLang } from "@/hooks/useLocale";
import CountUp from "@/components/common/CountUp";

const labels = {
  en: {
    total: "All exam papers",
    published: "Published",
    drafts: "Drafts",
    archived: "Archived",
    downloaded: "Download requests",
    visitors: "Site visits",
    storage: "Storage used",
    downloadHint: "Issued download links",
    visitorHint: "Browser sessions",
    storageHint: "Currently attached PDFs",
    statsError: "Unavailable",
    documents: "Exam papers — first page",
    noDocs: "No exam papers yet.",
    title: "Title",
    university: "University",
    year: "Academic year",
    status: "Status",
    file: "PDF",
    solution: "Solution",
    updated: "Updated",
    publicPage: "View public page",
    pageInfo: "Showing up to 10 records from the admin API.",
    unauthorized:
      "Your administrator session could not be verified. Check your session.",
    checkSession: "Check session",
    refresh: "Refresh",
  },
  fr: {
    total: "Tous les sujets",
    published: "Publiés",
    drafts: "Brouillons",
    archived: "Archivés",
    downloaded: "Demandes de téléchargement",
    visitors: "Visites du site",
    storage: "Stockage utilisé",
    downloadHint: "Liens de téléchargement délivrés",
    visitorHint: "Sessions de navigation",
    storageHint: "PDF actuellement associés",
    statsError: "Indisponible",
    documents: "Sujets — première page",
    noDocs: "Aucun sujet pour le moment.",
    title: "Titre",
    university: "Université",
    year: "Année universitaire",
    status: "Statut",
    file: "PDF",
    solution: "Corrigé",
    updated: "Mis à jour",
    publicPage: "Voir la page publique",
    pageInfo: "Jusqu’à 10 sujets provenant de l’API d’administration.",
    unauthorized:
      "Votre session administrateur n’a pas pu être vérifiée. Vérifiez votre session.",
    checkSession: "Vérifier la session",
    refresh: "Actualiser",
  },
  ar: {
    total: "إجمالي المواضيع",
    published: "المواضيع المنشورة",
    drafts: "المسودات",
    archived: "المواضيع المؤرشفة",
    downloaded: "طلبات التحميل",
    visitors: "زيارات الموقع",
    storage: "حجم الملفات",
    downloadHint: "روابط التحميل الصادرة",
    visitorHint: "جلسات المتصفح",
    storageHint: "ملفات PDF المرفقة حاليًا",
    statsError: "غير متاح",
    documents: "مواضيع الدكتوراه — الصفحة الأولى",
    noDocs: "لا توجد مواضيع بعد.",
    title: "عنوان الموضوع",
    university: "الجامعة",
    year: "السنة الجامعية",
    status: "الحالة",
    file: "PDF",
    solution: "الحل",
    updated: "آخر تحديث",
    publicPage: "عرض الصفحة العامة",
    pageInfo: "عرض ما يصل إلى 10 مواضيع قادمة من واجهة الإدارة.",
    unauthorized: "تعذر التحقق من جلسة المسؤول. تحقق من الجلسة.",
    checkSession: "التحقق من الجلسة",
    refresh: "تحديث",
  },
};

// Analytics types and API request are kept in this page — no new frontend files.
interface OverviewAnalytics {
  visits: number;
  downloadRequests: string;
  storedBytes: string;
}

function isDecimal(value: unknown): value is string {
  return typeof value === "string" && /^(0|[1-9]\d{0,18})$/.test(value);
}

async function getAnalytics(signal?: AbortSignal): Promise<OverviewAnalytics> {
  const result = await api.get<OverviewAnalytics>("/admin/analytics", {
    signal,
    cache: "no-store",
  });

  if (
    !result ||
    !Number.isSafeInteger(result.visits) ||
    result.visits < 0 ||
    !isDecimal(result.downloadRequests) ||
    !isDecimal(result.storedBytes)
  ) {
    throw new ApiError(500, "Unexpected analytics response");
  }

  return result;
}

function formatStorage(bytes: number, lang: string): string {
  const units = ["B", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB"];
  let size = bytes;
  let index = 0;

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }

  return (
    new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(size) +
    " " +
    units[index]
  );
}

export default function AdminOverviewPage() {

  const { t } = useTranslation();
  const lang = useLang();
  const copy = labels[lang];
  const { admin, status, refreshSession, pending } = useAdminAuth();
  const query = useAdminOverview();

  const analytics = useQuery({
    queryKey: ["admin", admin?.id ?? null, "analytics"] as const,
    queryFn: ({ signal }) => getAnalytics(signal),
    enabled: status === "authenticated" && !!admin && !pending,
    staleTime: 15_000,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
  const openReports = useOpenReportCount();
  const reportsCopy = useReportsCopy();
  useDocumentTitle(t("admin.overview.title"));

  const number = new Intl.NumberFormat(lang);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });

  const statusLabel: Record<ApiExamStatus, string> = {
    DRAFT: copy.drafts,
    PUBLISHED: copy.published,
    ARCHIVED: copy.archived,
  };

  const authError =
    query.error instanceof ApiError && [401, 403].includes(query.error.status);

  const data = query.data;

  return (
    <section className="space-y-6">
      {/* Header with title, description, and refresh button */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {t("admin.overview.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("admin.overview.description")}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={
            query.isFetching || analytics.isFetching || openReports.isFetching || !!pending
          }
          onClick={() => {
            void query.refetch();
            void analytics.refetch();
            void openReports.refetch();
          }}
        >
          {query.isFetching || analytics.isFetching || openReports.isFetching ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <RefreshCw />
          )}
          {copy.refresh}
        </Button>
      </header>

      {query.isPending || pending === "signingOut" ? (
        <div role="status" aria-busy="true" className="space-y-6">
          <span className="sr-only">{t("common.loading")}</span>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-xl" />
        </div>
      ) : query.isError || !data ? (
        <div role="alert" className="rounded-xl border bg-card p-6 text-center">
          <WifiOff className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-3 font-semibold">{t("errors.load.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {authError ? copy.unauthorized : t("errors.load.body")}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => {
              if (authError) void refreshSession();
              else void query.refetch();
            }}
          >
            <RefreshCw />
            {authError ? copy.checkSession : t("common.retry")}
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: copy.total,
                value: data.total,
                icon: Files,
                color: "text-brand",
              },
              {
                label: copy.published,
                value: data.published,
                icon: CircleCheck,
                color: "text-green-600 dark:text-green-400",
              },
              {
                label: copy.drafts,
                value: data.drafts,
                icon: FileText,
                color: "text-amber-600 dark:text-amber-400",
              },
              {
                label: copy.archived,
                value: data.archived,
                icon: Archive,
                color: "text-muted-foreground",
              },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <stat.icon
                    className={`size-5 shrink-0 ${stat.color}`}
                    aria-hidden
                  />
                </div>
                <p className="mt-3 text-3xl font-semibold tabular-nums">
                  <CountUp value={stat.value} format={number.format} />
                </p>
              </div>
            ))}

            {/* Download requests, visitors and storage */}
            {[
              {
                label: copy.downloaded,
                hint: copy.downloadHint,
                value: analytics.data ? Number(analytics.data.downloadRequests) : null,
                exactValue: analytics.data ? number.format(BigInt(analytics.data.downloadRequests)) : null,
                format: number.format,
                icon: Download,
                color: "text-brand",
              },
              {
                label: copy.visitors,
                hint: copy.visitorHint,
                value: analytics.data?.visits ?? null,
                exactValue: analytics.data ? number.format(analytics.data.visits) : null,
                format: number.format,
                icon: Users,
                color: "text-violet-600 dark:text-violet-400",
              },
              {
                label: copy.storage,
                hint: copy.storageHint,
                value: analytics.data ? Number(analytics.data.storedBytes) : null,
                exactValue: analytics.data ? formatStorage(Number(analytics.data.storedBytes), lang) : null,
                format: (value: number) => formatStorage(value, lang),
                icon: HardDrive,
                color: "text-cyan-600 dark:text-cyan-400",
              },
            ].map((stat) => (
              <div key={stat.label} className="min-w-0 rounded-xl border bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <stat.icon
                    className={`size-5 shrink-0 ${stat.color}`}
                    aria-hidden
                  />
                </div>

                {analytics.isPending ? (
                  <Skeleton className="mt-3 h-8 w-24" />
                ) : analytics.isError || stat.value == null ? (
                  <p className="mt-3 text-sm text-muted-foreground">{copy.statsError}</p>
                ) : (
                  <p className="mt-3 overflow-x-auto text-3xl font-semibold tabular-nums">
                    {Number.isSafeInteger(stat.value) ? (
                      <CountUp value={stat.value} format={stat.format} />
                    ) : (
                      stat.exactValue
                    )}
                  </p>
                )}

                <p className="mt-2 text-xs text-muted-foreground">{stat.hint}</p>
              </div>
            ))}

            {/* Open Reports is part of the statistics grid */}
            <Link
              to="/admin/reports"
              className="block rounded-xl border bg-card p-5 transition-colors hover:bg-muted/30"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  {reportsCopy.openCount}
                </p>
                <Flag
                  className="size-5 text-amber-600 dark:text-amber-400"
                  aria-hidden
                />
              </div>
              {openReports.isPending ? (
                <Skeleton className="mt-3 h-8 w-20" />
              ) : openReports.isError || openReports.data == null ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {reportsCopy.error}
                </p>
              ) : (
                <p className="mt-3 text-3xl font-semibold tabular-nums">
                  <CountUp value={openReports.data} format={number.format} />
                </p>
              )}
            </Link>
          </div>

          <section
            aria-labelledby="admin-overview-documents"
            className="overflow-hidden rounded-xl border bg-card"
          >
            <div className="border-b px-5 py-4">
              <h2 id="admin-overview-documents" className="font-semibold">
                {copy.documents}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {copy.pageInfo}
              </p>
            </div>
            {data.exams.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <FileQuestion className="mx-auto size-8" />
                <p className="mt-3 text-sm">{copy.noDocs}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="border-b bg-muted/30 text-muted-foreground">
                    <tr>
                      {[
                        copy.title,
                        copy.university,
                        copy.year,
                        copy.status,
                        copy.file,
                        copy.solution,
                        copy.updated,
                      ].map((label) => (
                        <th
                          key={label}
                          scope="col"
                          className="px-4 py-3 text-start text-xs font-medium"
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.exams.map((exam) => (
                      <tr key={exam.id} className="hover:bg-muted/30">
                        <td className="max-w-[300px] px-4 py-3">
                          <p className="break-words font-medium">
                            {exam.title}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {exam.subject.name}
                          </p>
                          {exam.status === "PUBLISHED" && (
                            <Link
                              to={`/exams/${encodeURIComponent(exam.id)}`}
                              className="mt-1 inline-flex items-center gap-1 text-xs text-brand hover:underline"
                            >
                              {copy.publicPage}
                              <ExternalLink className="size-3" />
                            </Link>
                          )}
                        </td>
                        <td className="px-4 py-3">{exam.university.name}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {exam.academicYearStart}–{exam.academicYearStart + 1}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              exam.status === "PUBLISHED" ? "brand" : "muted"
                            }
                          >
                            {statusLabel[exam.status]}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          {t(
                            exam.files.some((file) => file.kind === "EXAM")
                              ? "common.yes"
                              : "common.no",
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {t(
                            exam.files.some((file) => file.kind === "SOLUTION")
                              ? "common.yes"
                              : "common.no",
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {Number.isNaN(Date.parse(exam.updatedAt))
                            ? "—"
                            : date.format(new Date(exam.updatedAt))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
