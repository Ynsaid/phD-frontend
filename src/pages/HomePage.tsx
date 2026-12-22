import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  Building2,
  FileText,
  Layers,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Container from "@/components/common/Container";
import SectionHeader, { SectionLink } from "@/components/common/SectionHeader";
import { HomeSectionsSkeleton } from "@/components/common/Skeletons";
import ApiQueryGate from "@/components/common/ApiQueryGate";
import { FieldCard } from "@/components/catalog/ApiCatalogCards";
import { ApiExamList } from "@/components/exams/ApiExamList";
import {
  useFields,
  useSpecializations,
  useSubjects,
  useUniversities,
} from "@/hooks/queries/useCatalog";
import { useExams } from "@/hooks/queries/useExams";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLang } from "@/hooks/useLocale";
import { getLocalizedName } from "@/lib/localization";
import { examsPath } from "@/lib/catalog-routes";
import { formatNumber } from "@/lib/format";

const HERO_IMAGES = [
  "/hero/img1.webp",
  "/hero/img2.webp",
  "/hero/img3.webp",
  "/hero/img4.webp",
  "/hero/img5.webp",
];

type AppLang = ReturnType<typeof useLang>;
const SLIDE_INTERVAL = 5000;

function HeroSlider() {
  const [active, setActive] = useState(0);
  const [requested, setRequested] = useState(0);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [failed, setFailed] = useState<number[]>([]);

  // Keep the previous image visible until the requested image has loaded.
  useEffect(() => {
    if (failed.includes(requested)) {
      setRequested(active);
    } else if (loaded.includes(requested)) {
      setActive(requested);
    }
  }, [requested, loaded, failed, active]);

  // Request only one additional image after each slide interval.
  useEffect(() => {
    if (requested !== active) return;
    if (!loaded.includes(active) && !failed.includes(active)) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const next = Array.from(
      { length: HERO_IMAGES.length - 1 },
      (_, offset) => (active + offset + 1) % HERO_IMAGES.length,
    ).find((index) => !failed.includes(index));
    if (next === undefined) return;

    let id: number | undefined;
    function schedule() {
      if (id !== undefined) window.clearTimeout(id);
      if (!motion.matches) {
        id = window.setTimeout(() => {
          if (!motion.matches) setRequested(next!);
        }, SLIDE_INTERVAL);
      }
    }

    schedule();
    motion.addEventListener("change", schedule);
    return () => {
      if (id !== undefined) window.clearTimeout(id);
      motion.removeEventListener("change", schedule);
    };
  }, [active, requested, loaded, failed]);

  return (
    <>
      <div aria-hidden className="absolute inset-0 -z-20">
        {HERO_IMAGES.map((src, i) => {
          if (failed.includes(i)) return null;
          if (i !== active && i !== requested && !loaded.includes(i)) {
            return null;
          }
          return (
            <img
              key={src}
              src={src}
              alt=""
              loading="eager"
              fetchPriority={i === 0 ? "high" : "auto"}
              decoding="async"
              onLoad={() =>
                setLoaded((prev) => prev.includes(i) ? prev : [...prev, i])
              }
              onError={() =>
                setFailed((prev) => prev.includes(i) ? prev : [...prev, i])
              }
              className={`absolute inset-0 size-full object-cover transition-opacity duration-[1500ms] ease-in-out motion-reduce:transition-none ${i === active ? "opacity-50" : "opacity-0"}`}
            />
          );
        })}
      </div>

      {/* Soft fade so text stays readable and the hero blends into the page */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-b from-background/50 via-background/30 to-background"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center">
        {HERO_IMAGES.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Slide ${i + 1}`}
            aria-current={i === active}
            disabled={failed.includes(i)}
            onClick={() => setRequested(i)}
            className="group pointer-events-auto inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-primary focus-visible:-outline-offset-2"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${i === active ? "w-6 bg-foreground/70" : "w-1.5 bg-foreground/30 group-hover:bg-foreground/50"}`}
            />
          </button>
        ))}
      </div>
    </>
  );
}

function CountUp({
  value,
  lang,
  duration = 1800,
}: {
  value: number;
  lang: AppLang;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  const [display, setDisplay] = useState(0);

  // Track whether the number is on screen (enter and leave)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.6, rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // Reset to 0 when leaving the screen, so it counts again on the next scroll
    if (!inView) {
      setDisplay(0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration]);

  return (
    <>
      <span ref={ref} aria-hidden>
        {formatNumber(display, lang)}
      </span>
      <span className="sr-only">{formatNumber(value, lang)}</span>
    </>
  );
}

export default function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  useDocumentTitle(null);
  return (
    <>
      <section
        aria-labelledby="hero-title"
        className="relative isolate flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden border-b"
      >
        <HeroSlider />
        <Container className="py-16">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <p className="inline-flex items-center gap-2 rounded-md border border-foreground bg-foreground px-2.5 py-1 text-xs font-medium text-background">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              {t("home.eyebrow")}
            </p>
            <h1
              id="hero-title"
              className="mt-5 text-4xl font-semibold leading-[1.1] text-balance ltr:tracking-tight sm:text-5xl"
            >
              {t("home.title")}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-muted-foreground text-pretty sm:text-lg">
              {t("home.subtitle")}
            </p>
            <form
              className="mt-7 flex w-full max-w-2xl gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(examsPath({ q: query.trim() }));
              }}
            >
              <Input
                className="h-12 bg-background/80 backdrop-blur"
                type="search"
                maxLength={100}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("browse.searchPlaceholder")}
                aria-label={t("search.label")}
              />
              <Button type="submit" size="lg">
                <Search />
                {t("search.submit")}
              </Button>
            </form>
            <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/exams">
                  <FileText />
                  {t("home.ctaBrowse")}
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-background/80 backdrop-blur"
              >
                <Link to="/fields">
                  {t("apiPages.fields")}
                  <ArrowRight className="rtl:rotate-180" />
                </Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
      <HomeSections />
    </>
  );
}

const headerCenter =
  "mx-auto flex max-w-3xl flex-col items-center text-center [&>*]:items-center [&>*]:justify-center [&>*]:text-center";

function HomeSections() {
  const { t } = useTranslation();
  const lang = useLang();
  const fields = useFields();
  const specs = useSpecializations();
  const subjects = useSubjects();
  const universities = useUniversities();
  const recent = useExams({ sort: "recent", limit: 5 });
  const stats = [
    {
      icon: FileText,
      label: t("stats.papers"),
      value: recent.data?.pagination.total,
    },
    {
      icon: Layers,
      label: t("stats.specializations"),
      value: specs.data?.length,
    },
    {
      icon: BookOpen,
      label: t("stats.subjects"),
      value: subjects.data?.length,
    },
    {
      icon: Building2,
      label: t("stats.universities"),
      value: universities.data?.length,
    },
  ];
  return (
    <Container className="space-y-16 py-10 text-center sm:space-y-20 sm:py-14">
      {/* Stats */}
      <section aria-label={t("stats.label")}>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center bg-card px-5 py-6 sm:px-6 sm:py-8"
            >
              <dt className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <stat.icon className="size-4" aria-hidden />
                {stat.label}
              </dt>
              <dd className="mt-2 text-4xl font-bold tabular sm:text-5xl lg:text-6xl">
                {stat.value === undefined ? (
                  "—"
                ) : (
                  <CountUp value={stat.value} lang={lang} />
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <div className={headerCenter}>
          <SectionHeader
            id="homepage-1"
            title={t("apiPages.fields")}
            description={t("apiPages.fieldsDescription")}
            action={<SectionLink to="/fields" />}
          />
        </div>
        <ApiQueryGate
          queries={[fields, specs]}
          fallback={<HomeSectionsSkeleton />}
        >
          {fields.data?.length ? (
            <div className="mt-6 grid gap-4 text-start sm:grid-cols-2 lg:grid-cols-3">
              {fields.data.map((field) => (
                <FieldCard
                  key={field.id}
                  field={field}
                  count={
                    specs.data?.filter((spec) => spec.field.id === field.id)
                      .length
                  }
                />
              ))}
            </div>
          ) : (
            <p className="mt-5 text-muted-foreground">
              {t("apiPages.noFields")}
            </p>
          )}
        </ApiQueryGate>
      </section>
      <section>
        <div className={headerCenter}>
          <SectionHeader
            id="homepage-2"
            title={t("home.recent.title")}
            description={t("home.recent.description")}
            action={<SectionLink to={examsPath({ sort: "recent" })} />}
          />
        </div>
        <ApiQueryGate
          queries={[recent]}
          fallback={<p className="py-5">{t("common.loading")}</p>}
        >
          <div className="mx-auto max-w-4xl text-start">
            {recent.data?.data.length ? (
              <ApiExamList exams={recent.data.data} />
            ) : (
              <p className="mt-5 text-center text-muted-foreground">
                {t("subject.noPapersYet")}
              </p>
            )}
          </div>
        </ApiQueryGate>
      </section>
      <section>
        <div className={headerCenter}>
          <SectionHeader
            id="homepage-3"
            title={t("home.covered.title")}
            description={t("home.covered.description")}
          />
        </div>
        <ApiQueryGate
          queries={[subjects]}
          fallback={<p className="py-5">{t("common.loading")}</p>}
        >
          <ul className="mx-auto mt-6 max-w-3xl divide-y overflow-hidden rounded-xl border bg-card text-start">
            {[...(subjects.data ?? [])]
              .filter((s) => s._count.exams > 0)
              .sort((a, b) => b._count.exams - a._count.exams)
              .slice(0, 6)
              .map((s) => (
                <li key={s.id}>
                  <Link
                    to={examsPath({ subject: s.slug })}
                    className="flex items-center justify-between gap-3 p-4 text-sm hover:bg-accent"
                  >
                    <span>{getLocalizedName(s, lang)}</span>
                    <span className="text-muted-foreground">
                      {t("common.papers", { count: s._count.exams })}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </ApiQueryGate>
      </section>
      <section>
        <div className={headerCenter}>
          <SectionHeader
            id="homepage-4"
            title={t("home.universities.title")}
            description={t("home.universities.description")}
            action={<SectionLink to="/universities" />}
          />
        </div>
        <ApiQueryGate
          queries={[universities]}
          fallback={<p>{t("common.loading")}</p>}
        >
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {(universities.data ?? []).map((u) => (
              <li key={u.id}>
                <Link
                  to={examsPath({ university: u.slug })}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-card px-3.5 text-sm hover:bg-accent"
                >
                  <Building2 className="size-4" />
                  {getLocalizedName(u, lang)}
                  <span className="text-muted-foreground">
                    {u._count.exams}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </ApiQueryGate>
      </section>
    </Container>
  );
}
