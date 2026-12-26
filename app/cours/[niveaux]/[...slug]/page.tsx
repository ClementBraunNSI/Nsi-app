import React from 'react';
import fs from 'fs';
import matter from 'gray-matter';
import { MDXRemote } from 'next-mdx-remote/rsc';
import dynamic from 'next/dynamic';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { Metadata } from 'next';
import { HIDDEN_LEVELS, contentFolderFromParam, coursePath, getNsiLevel, seoLevelName } from '@/lib/nsi-levels';
import PreviewUnlock from '@/components/preview/PreviewUnlock';
import { chapterImageFromData, getResourceKind, levelFoxFromNiveau } from '@/lib/chapter-utils';
import { isChasseProjectSlug } from '@/lib/chasse-project-editions';
import ChasseEditionPicker from '@/components/chasse/ChasseEditionPicker';
import { resolveCourseFile } from '@/lib/content-path';
import { getAuthContext, viewerFromAuth } from '@/lib/auth';
import { canAccessCourse } from '@/lib/course-access';
import { decorDe, seasonAt, seasonOverride } from '@/lib/seasons';
import '../../fiche-large.css';
import '../../paysage.css';

const RESERVED_TITLE = 'Cours réservé';
const RESERVED_DESCRIPTION = 'Ce contenu est réservé.';
const SITE_ORIGIN = 'https://www.clementbraun.info';

function courseOgImage(title: string, chapter?: string) {
  const ogUrl = new URL('/api/og', SITE_ORIGIN);
  ogUrl.searchParams.set('title', title);
  if (chapter) ogUrl.searchParams.set('chapter', chapter);
  return {
    url: ogUrl.toString(),
    width: 1200,
    height: 630,
    alt: title,
  };
}

function reservedCourseMetadata(): Metadata {
  return {
    title: RESERVED_TITLE,
    description: RESERVED_DESCRIPTION,
    openGraph: {
      title: RESERVED_TITLE,
      description: RESERVED_DESCRIPTION,
      type: 'article',
      images: [courseOgImage(RESERVED_TITLE, 'NSI')],
    },
  };
}

export async function generateMetadata({ params }: { params: Promise<{ niveaux: string, slug: string[] }> }): Promise<Metadata> {
  const { niveaux, slug } = await params;
  
  const slugStr = Array.isArray(slug) 
    ? slug.map(s => decodeURIComponent(s)).join('/') 
    : decodeURIComponent(slug);

  const folder = contentFolderFromParam(niveaux);
  // Parcours caché : ni titre ni existence de la fiche avant le code d'aperçu.
  if (folder && HIDDEN_LEVELS.has(folder) && !(await getAuthContext()).previewUnlocked) {
    return { ...reservedCourseMetadata(), robots: { index: false, follow: false } };
  }
  const filePath = folder ? resolveCourseFile(folder, slugStr) : null;

  if (!folder || !filePath) {
    return {
      title: 'Cours non trouvé',
    };
  }

  const fileContent = fs.readFileSync(filePath, 'utf8');
  const { data } = matter(fileContent);
  const auth = await getAuthContext();
  if (!canAccessCourse(data, viewerFromAuth(auth))) {
    return reservedCourseMetadata();
  }

  const levelName = seoLevelName(folder);
  const courseTitle = String(data.title || slugStr);
  const title = `${courseTitle} | ${levelName}`;
  const description = String(data.description || `Cours de ${levelName}.`);

  return {
    title,
    description,
    ...(HIDDEN_LEVELS.has(folder) ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: coursePath(folder, slugStr),
    },
    openGraph: {
      title,
      description,
      type: 'article',
      images: [courseOgImage(courseTitle, data.chapter ? String(data.chapter) : undefined)],
    },
  };
}

// Importation des composants pour les onglets
import { ExerciseTabs, ExerciseSection, Enonce, Exemple, type SheetPageHead } from '@/components/ExerciseTabs';
import { Correction, Verification } from '@/components/SolutionBlocks';
import { RevealCorrection } from '@/components/projection/RevealCorrection';
import { VonNeumann } from '@/components/mdx/VonNeumannDiagram';
import ProjectionShell from '@/components/projection/ProjectionShell';
import { Admonition } from '@/components/Admonition';
import { Icone, Renard, Renards } from '@/components/mdx/CourseMarks';
import { Indice, Indices } from '@/components/mdx/Indices';
import { PostIt } from '@/components/mdx/PostIt';
import { Etape, Etapes } from '@/components/mdx/CourseSteps';
import { CoursParties, Partie, RangPartie } from '@/components/mdx/CourseParts';
import { Encadre } from '@/components/mdx/Encadre';
import { Notion, NotionAdmonition } from '@/components/cours/Notion';
import CoursImage, { type ImageSize } from '@/components/cours/CoursImage';
import CodeCours from '@/components/cours/CodeCours';
import EnteteCours from '@/components/cours/EnteteCours';
import Horizon from '@/components/cours/Horizon';
import ProgressionLecture from '@/components/cours/ProgressionLecture';
import Reperes from '@/components/cours/Reperes';
import { splitIntoSteps, wantsSteps } from '@/lib/course-steps';
import { splitIntoParts, transformEncadres, wantsParts } from '@/lib/course-parts';
import { courseReading } from '@/lib/course-reading';
import { COURSE_WIDGETS, SNT_WIDGETS } from '@/lib/course-widgets';
import COURSE_IMAGE_SIZES from '@/lib/course-image-sizes.json';
import { transformAdmonitions } from '@/lib/admonition-utils';
import { stripHiddenExerciseBlocks } from '@/lib/exercise-statement';
import { introLabel, keepPunctuation, prepareStatements, splitSheetPage, wrapStatementCode } from '@/lib/exercise-sheet';
// Widgets interactifs MDX: lazy-load pour réduire le bundle "cours"
// (beaucoup de ces composants chargent des lib lourdes: Monaco, Pyodide, Leaflet, ReactFlow, etc.)
const SqlEditor = dynamic(() => import('@/components/SqlEditor'), { loading: () => null });
const SqlTable = dynamic(() => import('@/components/SqlTable'), { loading: () => null });
const WebPreview = dynamic(() => import('@/components/interactive/WebPreview'), { loading: () => null });
const PixelManipulator = dynamic(() => import('@/components/interactive/PixelManipulator'), { loading: () => null });
const SocialGraph = dynamic(() => import('@/components/interactive/SocialGraph'), { loading: () => null });
const PacketTracer = dynamic(() => import('@/components/interactive/PacketTracer'), { loading: () => null });
const CsvDetective = dynamic(() => import('@/components/interactive/CsvDetective'), { loading: () => null });
const TrilaterationMap = dynamic(() => import('@/components/interactive/TrilaterationMap'), { loading: () => null });
const IotSimulator = dynamic(() => import('@/components/interactive/IotSimulator'), { loading: () => null });
const BinaryPixelArt = dynamic(() => import('@/components/interactive/BinaryPixelArt'), { loading: () => null });
const AlgorithmRace = dynamic(() => import('@/components/interactive/AlgorithmRace'), { loading: () => null });
const PasswordCracker = dynamic(() => import('@/components/interactive/PasswordCracker'), { loading: () => null });
const ImageManipulator = dynamic(() => import('@/components/interactive/ImageManipulator'), { loading: () => null });
const EncapsulationVisualizer = dynamic(() => import('@/components/interactive/EncapsulationVisualizer'), { loading: () => null });
const TcpIpLayers = dynamic(() => import('@/components/interactive/TcpIpLayers'), { loading: () => null });
const GpsCoordinates = dynamic(() => import('@/components/interactive/GpsCoordinates'), { loading: () => null });
const NmeaDecoder = dynamic(() => import('@/components/interactive/NmeaDecoder'), { loading: () => null });
const CookieManager = dynamic(() => import('@/components/interactive/CookieManager'), { loading: () => null });
const HttpsSimulator = dynamic(() => import('@/components/interactive/HttpsSimulator'), { loading: () => null });
const DnsResolver = dynamic(() => import('@/components/interactive/DnsResolver'), { loading: () => null });
const UrlBuilder = dynamic(() => import('@/components/interactive/UrlBuilder'), { loading: () => null });
const HttpMethodVisualizer = dynamic(() => import('@/components/interactive/HttpMethodVisualizer'), { loading: () => null });
const PageRankVisualizer = dynamic(() => import('@/components/interactive/PageRankVisualizer'), { loading: () => null });
const HtmlStructureExplorer = dynamic(() => import('@/components/interactive/HtmlStructureExplorer'), { loading: () => null });
const GraphMetricsExplorer = dynamic(() => import('@/components/interactive/GraphMetricsExplorer'), { loading: () => null });
const CloudArchitecture = dynamic(() => import('@/components/interactive/CloudArchitecture'), { loading: () => null });
const RgpdRights = dynamic(() => import('@/components/interactive/RgpdRights'), { loading: () => null });
const ImageCompression = dynamic(() => import('@/components/interactive/ImageCompression'), { loading: () => null });
const ImageRights = dynamic(() => import('@/components/interactive/ImageRights'), { loading: () => null });
const IotInterface = dynamic(() => import('@/components/interactive/IotInterface'), { loading: () => null });
const FilterBubble = dynamic(() => import('@/components/interactive/FilterBubble'), { loading: () => null });
const DataProcessor = dynamic(() => import('@/components/interactive/DataProcessor'), { loading: () => null });
const FilterPlayground = dynamic(() => import('@/components/interactive/FilterPlayground'), { loading: () => null });
const Quiz = dynamic(() => import('@/components/interactive/Quiz'), { loading: () => null });
const ReflectionInput = dynamic(() => import('@/components/interactive/ReflectionInput'), { loading: () => null });
const BugHunter = dynamic(() => import('@/components/interactive/BugHunter'), { loading: () => null });
const SortingVisualizer = dynamic(() => import('@/components/interactive/SortingVisualizer'), { loading: () => null });
const SortingComparator = dynamic(() => import('@/components/interactive/SortingComparator'), { loading: () => null });
const BinarySearchVisualizer = dynamic(() => import('@/components/interactive/BinarySearchVisualizer'), { loading: () => null });
const LinearVsBinarySearch = dynamic(() => import('@/components/interactive/LinearVsBinarySearch'), { loading: () => null });
const PythonPlayground = dynamic(() => import('@/components/interactive/PythonPlayground'), { loading: () => null });
const CarteGpsPlayground = dynamic(() => import('@/components/interactive/CarteGpsPlayground'), { loading: () => null });
const PygamePlayground = dynamic(() => import('@/components/interactive/PygamePlayground'), { loading: () => null });
const MonstersGallery = dynamic(() => import('@/components/interactive/MonstersGallery'), { loading: () => null });
const CallStackVisualizer = dynamic(() => import('@/components/interactive/CallStackVisualizer'), { loading: () => null });
const TreeVisualizer = dynamic(() => import('@/components/interactive/TreeVisualizer'), { loading: () => null });
const GraphVisualizer = dynamic(() => import('@/components/interactive/GraphVisualizer'), { loading: () => null });
const LinearStructureVisualizer = dynamic(() => import('@/components/interactive/LinearStructureVisualizer'), { loading: () => null });
import CourseNavigation from '@/components/CourseNavigation';
import MobileBlocker from '@/components/MobileBlocker';
import SheetTopBar, { SheetMenu } from '@/components/SheetTopBar';
import { readSheetChapter } from '@/lib/level-chapters';
import ResourceNotFound from '@/components/ResourceNotFound';
import InteractiveShell from '@/components/interactive/InteractiveShell';
import { IAI_WIDGETS } from '@/components/interactive/iai/registry';

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ niveaux: string, slug: string[] }>;
  searchParams: Promise<{ edition?: string; projection?: string; saison?: string }>;
}) {
  const { niveaux, slug } = await params;
  const { edition, projection, saison } = await searchParams;
  // La page est préparée à chaque visite : le paysage de la période est connu dès le premier affichage.
  const decor = decorDe(seasonOverride(saison ? `?saison=${saison}` : '') ?? seasonAt(new Date()).id);
  
  const slugStr = Array.isArray(slug) 
    ? slug.map(s => decodeURIComponent(s)).join('/') 
    : decodeURIComponent(slug);

  const folder = contentFolderFromParam(niveaux);
  if (folder && HIDDEN_LEVELS.has(folder) && !(await getAuthContext()).previewUnlocked) {
    return <PreviewUnlock />;
  }
  const filePath = folder ? resolveCourseFile(folder, slugStr) : null;

  if (!folder || !filePath) {
    return (
      <ResourceNotFound
        title="Cours non trouvé"
        description={`La ressource "${slugStr}" est introuvable pour ce niveau.`}
        actionHref={coursePath(niveaux)}
        actionLabel="Retour aux chapitres"
      />
    );
  }

  const fileContent = fs.readFileSync(filePath, 'utf8');
  const { content, data } = matter(fileContent);

  const auth = await getAuthContext();
  const allowed = canAccessCourse(data, viewerFromAuth(auth));

  if (!allowed) {
    return (
      <ResourceNotFound
        code={403}
        title={RESERVED_TITLE}
        description={
          auth.user
            ? "Vous n'avez pas la permission d'accéder à ce cours."
            : "Connecte-toi pour débloquer ce cours, sauvegarder ta progression et gagner des badges exclusifs."
        }
        actionHref={auth.user ? "/espace" : `/connexion?next=${encodeURIComponent(coursePath(niveaux, slugStr))}`}
        actionLabel={auth.user ? "Retour à l'espace" : "Se connecter"}
      />
    );
  }

  // Mode projection : réservé à un compte admin ou enseignant ; ignoré pour tous les autres.
  const projecting = projection === '1' && auth.isElevated;

  // Solution and test blocks are removed before MDX reaches the browser.
  // En projection, la correction reste, cachée derrière un bouton (RevealCorrection).
  const withoutHidden = prepareStatements(stripHiddenExerciseBlocks(content, { keepCorrection: projecting }));
  // Cours en parties (lib/course-parts.ts) : une partie à la fois, avec un sommaire ; pas en projection,
  // ni pour une fiche d'exercices ou un projet à étapes.
  // Projet : chaque titre ## devient une étape, choisie dans une mini-barre (lib/course-steps.ts).
  const parted = !projecting && !wantsSteps(data) && wantsParts(data, withoutHidden);
  // Grille de lecture (.cours-lecture) : les cours et les TP. Les fiches d'exercices, les projets à étapes et le parcours
  // caché IAI gardent leur propre présentation.
  const lecture = folder !== 'iai' && !wantsSteps(data) && !/<ExerciseTabs\b/.test(content);
  // next-mdx-remote 6 ignore par défaut les expressions ({…}) : les quiz IAI (options={[…]}) et
  // <MachineCompteurs a={3} /> en ont besoin. Le contenu vient du dépôt ; les expressions dangereuses restent bloquées.
  const allowExpressions = folder === 'iai';
  const contentWithAdmonitions = transformAdmonitions(
    lecture && !parted
      ? transformEncadres(withoutHidden, { lecture })
      : parted
      ? splitIntoParts(transformEncadres(withoutHidden, { lecture }), { lecture }).markdown
      : wantsSteps(data)
        ? splitIntoSteps(withoutHidden).markdown
        : withoutHidden,
  );

  // Fiche d'exercices (<ExerciseTabs>) : la page prend toute la largeur de l'écran (fiche-large.css).
  // Un cours sans fiche garde sa largeur de lecture ; la projection a sa propre mise en page.
  const wideSheet = !projecting && /<ExerciseTabs\b/.test(content);
  // Quand presque toute la page est la fiche, elle tient dans la fenêtre et son introduction s'ouvre dans un panneau.
  const kind = getResourceKind({ title: String(data.title || ''), slug: slugStr, description: String(data.description || ''), type: data.type });
  const sheetPage = projecting ? null : splitSheetPage(contentWithAdmonitions, { kind, stepped: wantsSteps(data) });

  // Chapitre de la fiche : retour, liste de ses fiches, précédente et suivante (même ordre que la page du niveau).
  const chapter = readSheetChapter(folder, slugStr, viewerFromAuth(auth));
  // Cours en parties : la navigation entre fiches ferme la dernière partie.
  const FinCours = () => (chapter ? <CourseNavigation chapter={chapter} fox={getNsiLevel(folder).image} /> : null);

  // Avec un compte, la place de l'éditeur est réservée dès le premier affichage.
  type TabsProps = React.ComponentProps<typeof ExerciseTabs>;
  const Tabs = (props: TabsProps) => <ExerciseTabs {...props} signedIn={Boolean(auth.user)} />;

  const baseMdxComponents = {
    ExerciseTabs: Tabs,
    ExerciseSection,
    Correction: projecting ? RevealCorrection : Correction,
    Enonce,
    Exemple,
    Verification,
    Admonition,
    Icone,
    Renard,
    Renards,
    Indices,
    Indice,
    PostIt,
    Etapes,
    Etape,
    CoursParties,
    Partie,
    Encadre,
    FinCours,
    VonNeumann,
    SqlEditor,
    SqlTable,
    WebPreview,
    PixelManipulator,
    SocialGraph,
    PacketTracer,
    CsvDetective,
    TrilaterationMap,
    IotSimulator,
    BinaryPixelArt,
    AlgorithmRace,
    PasswordCracker,
    ImageManipulator,
    EncapsulationVisualizer,
    TcpIpLayers,
    GpsCoordinates,
    NmeaDecoder,
    CookieManager,
    HttpsSimulator,
    DnsResolver,
    UrlBuilder,
    HttpMethodVisualizer,
    PageRankVisualizer,
    HtmlStructureExplorer,
    GraphMetricsExplorer,
    CloudArchitecture,
    RgpdRights,
    ImageCompression,
    ImageRights,
    IotInterface,
    FilterBubble,
    DataProcessor,
    FilterPlayground,
    Quiz,
    ReflectionInput,
    BugHunter,
    SortingVisualizer,
    SortingComparator,
    BinarySearchVisualizer,
    LinearVsBinarySearch,
    PythonPlayground,
    CarteGpsPlayground,
    PygamePlayground,
    MonstersGallery,
    CallStackVisualizer,
    TreeVisualizer,
    GraphVisualizer,
    LinearStructureVisualizer,
    ...IAI_WIDGETS,
  };

  const level = getNsiLevel(folder);
  const levelFox = levelFoxFromNiveau(folder);

  const mdxComponents = Object.fromEntries(
    Object.entries(baseMdxComponents).map(([name, Component]) => {
      const meta = lecture ? COURSE_WIDGETS[name] : folder === '1' ? SNT_WIDGETS[name] : undefined;
      if (!meta) return [name, Component];

      const FramedSntWidget = (props: Record<string, unknown>) => (
        <InteractiveShell title={meta.title} description={meta.description} marge={meta.marge}>
          {React.createElement(Component as React.ElementType, props)}
        </InteractiveShell>
      );
      FramedSntWidget.displayName = `Framed${name}`;
      return [name, FramedSntWidget];
    }),
  );
  const mdxOptions = {
    blockJS: !allowExpressions,
    mdxOptions: { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex, wrapStatementCode, keepPunctuation] },
  };

  if (sheetPage) {
    const head: SheetPageHead = {
      title: String(data.title || slugStr.replace(/[_-]/g, ' ')),
      back: chapter ? { href: chapter.href, label: chapter.name } : null,
      menu: chapter ? <SheetMenu chapter={chapter} short /> : null,
      intro: sheetPage.intro || data.meta ? (
        <>
          {data.meta ? <p className="fiche-rappels-resume">{String(data.meta)}</p> : null}
          {sheetPage.intro ? <MDXRemote source={sheetPage.intro} components={mdxComponents} options={mdxOptions} /> : null}
        </>
      ) : null,
      introLabel: introLabel(sheetPage.intro, kind),
      projectHref: auth.isElevated ? `${coursePath(niveaux, slugStr)}?projection=1` : undefined,
    };
    const PageTabs = (props: TabsProps) => <Tabs {...props} page={head} />;
    return (
      <div className="course-shell course-sheet-page" data-decor={decor}>
        <Horizon />
        <MobileBlocker />
        {/* Le texte MDX peut arriver après le début de l'hydratation. Posé directement dans le <div>, il ferait relire ce
            <div> par React, qui perdrait sa place dans la page ; le fragment avec une clé l'évite. */}
        <React.Fragment key="fiche">
          <MDXRemote source={sheetPage.tabs} components={{ ...mdxComponents, ExerciseTabs: PageTabs }} options={mdxOptions} />
        </React.Fragment>
        <button
          type="button"
          data-fox-easter-id="cours"
          aria-label="Secret renard cours"
          className="fox-secret-spot absolute top-2 right-2 z-20"
        />
        {/* Ordinateur : la fiche remplit la fenêtre, et les autres fiches du chapitre sont à côté de son titre. */}
        <div className={`course-wrap relative mx-auto px-3 pb-8 sm:px-6${sheetPage.after ? '' : ' md:hidden'}`}>
          {sheetPage.after ? (
            <article className="prose prose-slate course-prose fiche-apres">
              <MDXRemote source={sheetPage.after} components={mdxComponents} options={mdxOptions} />
            </article>
          ) : null}
          <FinCours />
        </div>
      </div>
    );
  }

  if (lecture) {
    const title = String(data.title || slugStr.replace(/[_-]/g, ' '));
    const readingComponents = {
      ...mdxComponents,
      Admonition: NotionAdmonition,
      Encadre: Notion,
      RangPartie,
      CoursParties: (props: React.ComponentProps<typeof CoursParties>) => <CoursParties {...props} lecture />,
      pre: CodeCours,
      img: ({ className, ...props }: React.ComponentProps<'img'>) =>
        className === 'cours-image' ? (
          <CoursImage src={String(props.src ?? '')} alt={props.alt} size={(COURSE_IMAGE_SIZES as Record<string, ImageSize>)[String(props.src)]} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img {...props} />
        ),
    };
    const article = (
      <article className="prose prose-slate max-w-none course-prose cours-article">
        <MDXRemote
          // Le titre « # … » du fichier est déjà celui de la page.
          source={contentWithAdmonitions.replace(/^\s*#\s+[^\n]*\n/, '')}
          components={readingComponents}
          options={{
            ...mdxOptions,
            mdxOptions: { ...mdxOptions.mdxOptions, rehypePlugins: [rehypeKatex, [rehypeHighlight, { detect: false }], courseReading] },
          }}
        />
      </article>
    );
    // Cours d'un seul tenant : son sommaire, à gauche, vient de ses titres.
    const outlined = !parted && (contentWithAdmonitions.replace(/```[\s\S]*?```/g, '').match(/^#{1,2}\s+\S/gm) ?? []).length > 2;

    return (
      <div className="min-h-screen course-shell cours-lecture" data-level={folder} data-decor={decor}>
        <MobileBlocker />
        <nav className="course-topnav" aria-label="Fiches du chapitre">
          <div className="course-topnav-inner mx-auto px-4 py-1.5 sm:px-8">{chapter ? <SheetTopBar chapter={chapter} /> : null}</div>
          <ProgressionLecture />
        </nav>

        <EnteteCours
          level={{ label: level.label, href: coursePath(niveaux) }}
          chapter={data.chapter ? { label: String(data.chapter), href: chapter?.href } : null}
          title={title}
          description={data.description ? String(data.description) : undefined}
          meta={data.meta ? String(data.meta) : undefined}
          image={data.chapter ? chapterImageFromData(folder, String(data.chapter)) : levelFox}
          sobre={projecting}
          projectHref={auth.isElevated ? `${coursePath(niveaux, slugStr)}?projection=1` : undefined}
        />

        <div className="course-wrap relative mx-auto px-3 pb-10 sm:px-8">
          <button
            type="button"
            data-fox-easter-id="cours"
            aria-label="Secret renard cours"
            className="fox-secret-spot absolute top-2 right-2 z-20"
          />

          {projecting ? (
            <ProjectionShell title={title} exitHref={coursePath(niveaux, slugStr)}>
              {article}
            </ProjectionShell>
          ) : parted ? (
            <div className="course-content">{article}</div>
          ) : (
            <div className={`course-content cours-simple${outlined ? ' is-outlined' : ''}`}>
              {outlined ? <Reperes className="is-cours" title="Sommaire" within=".cours-article" selector="h1, h2" /> : null}
              {article}
            </div>
          )}

          {parted ? null : <FinCours />}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen course-shell${wideSheet ? ' course-sheet-page' : ''}${parted ? ' course-parted' : ''}`} data-decor={decor}>
      <MobileBlocker />
      {/* Barre de navigation haute */}
      <nav className="course-topnav">
        <div className="course-topnav-inner max-w-5xl mx-auto px-4 py-1.5 sm:px-6">
          {chapter ? <SheetTopBar chapter={chapter} /> : null}
        </div>
        {parted ? null : <ProgressionLecture />}
      </nav>

      <EnteteCours
        className="sm:px-6"
        level={{ label: level.label, href: coursePath(niveaux) }}
        chapter={data.chapter ? { label: String(data.chapter), href: chapter?.href } : null}
        title={String(data.title || slugStr.replace(/[_-]/g, ' '))}
        description={data.description ? String(data.description) : undefined}
        meta={data.meta ? String(data.meta) : undefined}
        image={data.chapter && folder !== 'iai' ? chapterImageFromData(folder, String(data.chapter)) : levelFox}
        sobre={projecting}
        projectHref={auth.isElevated ? `${coursePath(niveaux, slugStr)}?projection=1` : undefined}
      />

      <div className="course-wrap relative max-w-7xl mx-auto px-3 pb-8 sm:px-6">
        <button
          type="button"
          data-fox-easter-id="cours"
          aria-label="Secret renard cours"
          className="fox-secret-spot absolute top-2 right-2 z-20"
        />
        <div>
          {isChasseProjectSlug(slugStr) && (
            <ChasseEditionPicker
              niveaux={niveaux}
              activeSlug={slugStr}
              edition={edition}
              layout="page"
            />
          )}

          <div className="course-content">
            {projecting ? (
              <ProjectionShell title={data.title || slugStr} exitHref={coursePath(niveaux, slugStr)}>
                <article className="prose prose-slate max-w-none course-prose course-prose-wide">
                  <MDXRemote
                    source={contentWithAdmonitions}
                    components={mdxComponents}
                    options={mdxOptions}
                  />
                </article>
              </ProjectionShell>
            ) : (
            <article className="prose prose-slate max-w-none course-prose course-prose-wide">
              <MDXRemote 
                source={contentWithAdmonitions}
                components={mdxComponents}
                options={mdxOptions}
              />
            </article>
            )}
          </div>

          {parted ? null : <FinCours />}
        </div>
      </div>
    </div>
  );
}
