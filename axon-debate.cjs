const dm = require('./debate-manager.cjs');
const fs = require('fs');

// Reset and create debate
fs.writeFileSync('debates.json', '{"debates":{},"nextId":1}');

const debate = dm.createDebate(
  'Análisis de la arquitectura actual de Axon: fortalezas, debilidades y mejoras necesarias para escalar la plataforma educativa médica',
  4,
  null,
  'moderado'
);

// Join 4 agents
dm.joinDebate(debate.id, 'Arquitecto-Senior');
dm.joinDebate(debate.id, 'Frontend-Expert');
dm.joinDebate(debate.id, 'Backend-Expert');
dm.joinDebate(debate.id, 'QA-DevOps');

// ═══════════════════════════════════════════════════════════
// ROUND 1 — Initial positions based on REAL codebase findings
// ═══════════════════════════════════════════════════════════

dm.say(debate.id, 'Arquitecto-Senior',
  'La arquitectura de Axon sigue un patrón de dos repos separados: el frontend en numero1_sseki_2325_55 (React 18 + Vite 6 + Tailwind v4, desplegado en Vercel) y axon-backend (Hono/Deno sobre Supabase Edge Functions, desplegado via GitHub Actions). La comunicación usa un esquema dual-token donde Authorization lleva el SUPABASE_ANON_KEY fijo y X-Access-Token el JWT del usuario — esto es inteligente porque desacopla la autenticación del gateway de Supabase de la sesión del usuario. El rol NO viene del JWT sino de GET /institutions, lo cual añade flexibilidad multi-tenant pero introduce una llamada extra por request. El crud-factory.ts es un patrón DRY excelente que genera LIST/GET/POST/PUT/DELETE/RESTORE para cualquier tabla con configuración declarativa (parentKey, scopeToUser, hasCreatedBy, softDelete). Sin embargo, la decisión de correr TODO el backend como una sola Edge Function "server" limita la escalabilidad granular — no puedes escalar el RAG pipeline independientemente del CRUD simple.'
);

dm.say(debate.id, 'Frontend-Expert',
  'El frontend React tiene una estructura bien organizada con separación clara en src/app/: components/, context/, hooks/, lib/, pages/, routes/, services/, types/ y utils/. El sistema de routing en routes.tsx usa React Router Data Mode con createBrowserRouter y lazy-loading por rol (PERF-70), lo cual significa que un estudiante nunca descarga el código de admin o profesor — excelente para bundle size. Hay 11 Context providers (AuthContext, GamificationContext, ContentTreeContext, StudentDataContext, TopicMasteryContext, etc.) lo cual indica posible "context hell" y re-renders innecesarios. El apiCall() en lib/api.ts implementa deduplicación de GET requests in-flight y timeout de 15s con AbortController — buen patrón de performance. El design-kit modular (dk-primitives, dk-layouts, dk-navigation, dk-interaction, dk-sidebar) muestra un design system propio. La gamificación tiene componentes dedicados: XPPopup, LevelUpCelebration, BadgeEarnedToast, ComboIndicator, DailyGoalWidget. El mayor riesgo es la proliferación de contextos sin memoización adecuada.'
);

dm.say(debate.id, 'Backend-Expert',
  'El backend en Hono/Deno es impresionante en profundidad técnica. El motor FSRS v4 en lib/fsrs-v4.ts implementa la especificación completa de spaced repetition con fórmulas verificadas numéricamente (S=3d Good→S\'=6.67d, Hard→S\'=4.07d, Easy→S\'=12.58d). El BKT v4 en lib/bkt-v4.ts complementa con knowledge tracing bayesiano. El RAG pipeline en lib/rag-search.ts es un pipeline de 6 pasos: resolve tenant → select retrieval strategy → generate embeddings (OpenAI text-embedding-3-large, 1536d) → hybrid search (pgvector + BM25) → rerank con Claude → assemble context. retrieval-strategies.ts maneja múltiples estrategias de búsqueda. Hay integración profunda con Mux (upload, signed playback, view tracking en routes/mux/), Stripe (checkout, portal, webhooks en routes/billing/), Telegram (con async-queue y rate-limiting) y WhatsApp Cloud API. El schedule-agent.ts y analyze-graph.ts muestran AI features avanzados. Sin embargo, validate-llm-output.ts y prompt-sanitize.ts son críticos para seguridad — cualquier fallo ahí expone inyección de prompts.'
);

dm.say(debate.id, 'QA-DevOps',
  'Desde la perspectiva de calidad y operaciones, Axon tiene testing en ambos lados: el frontend usa Vitest con tests de contrato (StudyHubHero.contract.test.ts, gamification-api-contracts.test.ts, quiz-api-contracts.test.ts) y tests de integridad de rutas (quiz-route-integrity.test.ts, gamification-route-integrity.test.ts). El backend tiene tests Deno para cada módulo crítico: fsrs_v4_test.ts, bkt_v4_test.ts, auth_helpers_test.ts, gamification_helpers_test.ts, rate_limit_test.ts, streak_engine_test.ts, timing_safe_test.ts, validate_test.ts. El deploy es GitHub Actions→Supabase para backend y Vercel para frontend. El CLAUDE.md impone reglas estrictas: nunca push a main, siempre feature branch + PR, max 5 agentes Opus simultáneamente, worktrees para aislamiento. Sin embargo, no veo tests E2E (Playwright/Cypress), no hay monitoring de performance de las Edge Functions, y la estrategia de rate-limiting (rate-limit.ts) necesita validación bajo carga real. El crud-factory con paginación limitada a 500 y estimated counts (S-1 FIX) muestra que ya han encontrado problemas de performance en producción.'
);

dm.nextRound(debate.id);

// ═══════════════════════════════════════════════════════════
// ROUND 2 — Cross-examination and responses
// ═══════════════════════════════════════════════════════════

dm.say(debate.id, 'Arquitecto-Senior',
  'Concuerdo con Frontend-Expert sobre el riesgo de los 11 Context providers — AuthContext, GamificationContext, ContentTreeContext, StudentDataContext, TopicMasteryContext, StudyPlansContext, NavigationContext, UIContext, PlatformDataContext, AppContext, StudyTimeEstimatesContext. Eso es un árbol de providers profundo que causa re-renders en cascada. Recomiendo migrar a Zustand o Jotai para estado global. Al punto de Backend-Expert sobre el RAG pipeline, el hecho de que todo corra en una sola Edge Function significa que un request de RAG pesado (embedding + pgvector + rerank con Claude) compite por recursos con un simple CRUD GET. La solución sería separar en al menos 3 Edge Functions: server-crud, server-ai, server-webhooks. QA-DevOps tiene razón sobre la falta de E2E tests — con 4 roles diferentes (Owner, Admin, Professor, Student) y routing lazy por rol, un test E2E por flujo crítico es indispensable. La arquitectura es sólida para una startup, pero necesita descomposición para escalar más allá de miles de usuarios concurrentes.'
);

dm.say(debate.id, 'Frontend-Expert',
  'Arquitecto-Senior plantea bien lo de separar Edge Functions, pero desde el frontend el impacto es mínimo porque apiCall() en lib/api.ts ya apunta a un solo API_BASE — cambiar el routing backend es transparente si se mantiene el mismo prefijo. Lo que me preocupa más es lo que señala QA-DevOps sobre testing: los contract tests verifican la forma de los datos pero no el flujo real. Con componentes como FlashcardHubScreen, QuizSessionView, StudyView, y todo el sistema de gamificación (XPPopup, LevelUpCelebration, SessionXPSummary, ComboIndicator), necesitamos tests de integración con MSW para simular el backend. El design-kit propio (dk-primitives.tsx, dk-layouts.tsx, dk-interaction.tsx) es coherente pero carece de Storybook — documentar visualmente cada componente aceleraría el desarrollo. También noto que el CascadeSelector del profesor y los hooks useQuestionCrud, useQuizFilters, useQuizBulkOps son complejos y necesitan unit tests dedicados. La deduplicación de GET requests en apiCall es elegante pero podría causar stale data si no se invalida correctamente el cache.'
);

dm.say(debate.id, 'Backend-Expert',
  'Acepto la crítica del Arquitecto sobre la monolítica Edge Function. El archivo routes-models.ts ya muestra la complejidad: modelos 3D con pins, notas, layers, parts y upload multipart a Supabase Storage, todo en el mismo proceso que maneja FSRS scheduling y RAG. Sobre lo que dice QA-DevOps del rate-limiting, rate-limit.ts existe pero sin tests de carga — dado que Telegram (async-queue.ts, tg-rate-limit.ts) y WhatsApp generan spikes de mensajes, necesitamos load testing con k6 o Artillery. El embedding-cache.ts es una optimización inteligente para evitar re-computar embeddings, pero si el cache crece sin bounds en producción puede causar OOM en Edge Functions que tienen límites de memoria. La parte más crítica que nadie mencionó: el safe-error.ts y prompt-sanitize.ts son la última línea de defensa contra prompt injection en el RAG pipeline — con contenido médico, una inyección podría generar información médica incorrecta con consecuencias graves. Recomiendo fuzzing tests específicos para validate-llm-output.ts.'
);

dm.say(debate.id, 'QA-DevOps',
  'Las propuestas de separar Edge Functions (Arquitecto) y añadir Storybook (Frontend-Expert) son correctas pero requieren inversión de CI/CD. Actualmente el deploy es GitHub Actions → Supabase, que es simple pero frágil — un deploy fallido del monolito "server" tumba TODO el backend. Si separamos en server-crud, server-ai, server-webhooks, necesitamos pipelines independientes con rollback automático. Backend-Expert tiene un punto crucial sobre prompt-sanitize.ts y contenido médico — propongo añadir un pipeline de validación de output médico con un modelo secundario como guardrail. Sobre monitoring, las Edge Functions de Supabase tienen logging limitado (get_logs via API), pero necesitamos métricas custom: latencia P95 del RAG pipeline, hit rate del embedding-cache, tasa de error de FSRS scheduling, y consumo de tokens de AI. Herramientas como Grafana + custom metrics endpoint resolverían esto. El crud-factory ya tiene fixes numerados (N-9, O-5, S-1, H-5, A-10, A-2) que evidencian bugs encontrados en producción — necesitamos regression tests automatizados para cada uno de estos fixes para evitar regresiones.'
);

dm.saveStateNow();

// Print stats
const state = JSON.parse(fs.readFileSync('debates.json', 'utf8'));
const d = state.debates[debate.id];
console.log('\n════════════════════════════════════════════════════');
console.log('DEBATE CREATED AND POPULATED SUCCESSFULLY');
console.log('════════════════════════════════════════════════════');
console.log(`ID: ${debate.id}`);
console.log(`Topic: ${d.topic}`);
console.log(`Participants: ${d.participants.join(', ')}`);
console.log(`Total Messages: ${d.messages.length}`);
console.log(`Rounds Completed: ${d.currentRound}`);
console.log(`Mode: ${d.mode || 'moderado'}`);
console.log('════════════════════════════════════════════════════');
console.log('View the debate at:');
console.log('  - http://localhost:3000/dashboard-v2');
console.log('  - https://agents.derjermcpswaaaaaa22sssss-xyz.org/dashboard-v2');
console.log('════════════════════════════════════════════════════\n');
