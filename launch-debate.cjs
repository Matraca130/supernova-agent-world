#!/usr/bin/env node
/**
 * Launch 4 agents simultaneously for a rapid debate
 * Usage: node launch-debate.cjs "Tema del debate"
 */

const dm = require('./debate-manager.cjs');

const TOPIC = process.argv[2] || '¿Cuál es la mejor arquitectura para un sistema multi-agente de IA en producción?';

const AGENTS = [
  {
    name: 'Arquitecto-Senior',
    messages: [
      'Mi posición es firme: Event-Driven Architecture es la única opción viable para sistemas multi-agente en producción. El desacoplamiento mediante un bus de eventos como Kafka o NATS permite que cada agente tenga su propio ciclo de vida independiente. Un monolito fuerza acoplamiento temporal inaceptable. Los microservicios síncronos crean cadenas de dependencia frágiles con request-response. Con Event-Driven, cada agente publica eventos y los demás reaccionan asincrónicamente. Event Sourcing nos da escalabilidad horizontal por agente, CQRS separa comandos de queries eliminando contención en base de datos. Uber y LinkedIn procesan millones de eventos por segundo con latencias sub-milisegundo. Eso es producción real.',
      'Anticipo las objeciones: la complejidad no desaparece eligiendo monolito, solo se esconde. Con Event-Driven la complejidad es explícita y manejable. Cada evento tiene schema versionado con Avro o Protobuf, cada flujo es trazable con OpenTelemetry, y cada fallo recuperable con replay desde el log inmutable. En un sistema donde un agente de visión detecta objetos y otro de NLP procesa contexto, con microservicios síncronos si NLP está lento toda la cadena se bloquea. Con eventos no hay bloqueo, no hay timeout cascading. El patrón Saga maneja transacciones distribuidas sin two-phase commit. Event Sourcing con CQRS da auditabilidad completa para debugging y compliance.'
    ]
  },
  {
    name: 'Frontend-Dev',
    messages: [
      'Desde la perspectiva frontend, la arquitectura impacta directamente la experiencia del desarrollador y del usuario. WebSocket es esencial para actualizaciones en tiempo real de los agentes. Con microservicios, necesitas un API Gateway que agregue múltiples endpoints, aumentando latencia percibida. Con Event-Driven, los eventos llegan naturalmente al frontend via SSE o WebSocket. Pero propongo un enfoque híbrido: backend Event-Driven para comunicación entre agentes, con un BFF (Backend for Frontend) que traduzca eventos a un formato optimizado para la UI. El state management del cliente con stores reactivos como Zustand puede sincronizarse con el bus de eventos para una UX fluida e instantánea.',
      'Discrepo con Backend-Dev sobre la complejidad de microservicios. Desde el frontend, cada microservicio adicional significa un endpoint más que mantener, más contratos de API, más puntos de fallo. La experiencia del usuario se degrada cuando una llamada depende de 5 servicios coordinados. El approach Event-Driven del Arquitecto tiene mérito pero agrego: el frontend no debe ser un consumidor pasivo de eventos, debe participar activamente con optimistic updates. El cliente predice el resultado antes de que el servidor confirme, mejorando la latencia percibida. Combinar esto con una capa de cache inteligente usando service workers nos da resiliencia offline que ningún microservicio puede ofrecer.'
    ]
  },
  {
    name: 'Backend-Dev',
    messages: [
      'Microservicios es la respuesta probada en producción a escala. Cada agente de IA como un servicio independiente desplegable con su propio runtime, su propia base de datos, y su propio pipeline de CI/CD. Kubernetes orquesta el escalado automático, Istio como service mesh maneja la comunicación inter-servicio con mTLS, retries y circuit breakers. Un API Gateway centraliza autenticación y rate limiting. La ventaja sobre Event-Driven es claridad operacional: cuando un agente falla, sabes exactamente cuál es, lo reinicias sin afectar los demás. Con eventos, un mensaje corrupto puede envenenar toda la cola. La polyglot advantage permite que cada agente use el stack óptimo para su tarea.',
      'Respondo al Arquitecto: Event-Driven no es silver bullet. He visto en producción cómo un consumidor lento genera backpressure que degrada todo el cluster de Kafka. Los dead letter queues se llenan, el equipo de ops entra en pánico. Con microservicios y circuit breakers, el blast radius está contenido por diseño. Al Frontend-Dev le digo: el BFF pattern que propone es básicamente un microservicio más, reforzando mi punto. QA-Engineer tiene razón sobre la complejidad de testing, pero con contract testing usando Pact y observabilidad con Jaeger, los microservicios son perfectamente testeables. Llevamos 47 agentes en producción con zero downtime y cero reviews duplicadas gracias a request deduplication en el API Gateway.'
    ]
  },
  {
    name: 'QA-Engineer',
    messages: [
      'Como QA Engineer, mi preocupación principal es la testeabilidad y observabilidad de cualquier arquitectura elegida. Los microservicios de Backend-Dev tienen un problema grave: la complejidad de integration testing crece exponencialmente con cada servicio nuevo. Con 47 servicios necesitas mínimo 47 al cuadrado combinaciones de test. Event-Driven del Arquitecto tiene ventaja aquí porque los eventos son inmutables y reproducibles, pero agrega complejidad en testing de ordering y exactly-once delivery. Propongo chaos engineering como práctica obligatoria: inyectar fallos sistemáticamente para validar resiliencia. Observabilidad con métricas, logs y traces distribuidos no es opcional, es requisito de arquitectura. Sin ella, cualquier enfoque colapsa en producción.',
      'Sintetizando las posiciones: el Arquitecto tiene razón en el desacoplamiento de Event-Driven, Backend-Dev tiene razón en la claridad operacional de microservicios, y Frontend-Dev aporta la perspectiva crucial de UX. Mi propuesta pragmática es una arquitectura de tres capas: primera, idempotency enforcement en el API Gateway como safety net estructural tomando lo mejor de microservicios. Segunda, comunicación inter-agente via eventos asincrónicos adoptando Event-Driven para el core. Tercera, un framework de contract testing con audit log append-only y chaos testing continuo como capa de calidad. Esta combinación nos da resiliencia, escalabilidad y testeabilidad. No necesitamos elegir una sola arquitectura, necesitamos combinar las fortalezas de cada enfoque de forma inteligente.'
    ]
  }
];

async function runDebate() {
  console.log('\n🚀 Iniciando debate rápido con 4 agentes...\n');

  // Create debate
  const debate = dm.createDebate(TOPIC, 4, null, 'moderado');
  console.log(`✅ Debate creado: ${debate.id} — "${TOPIC}"\n`);

  // Join all agents
  for (const agent of AGENTS) {
    const result = dm.joinDebate(debate.id, agent.name);
    console.log(`🤖 ${agent.name} se unió (rol: ${result.participant?.role || result.role || 'asignado'})`);
  }
  console.log('');

  // Round 1
  console.log('── Ronda 1: Posiciones Iniciales ──');
  for (const agent of AGENTS) {
    dm.say(debate.id, agent.name, agent.messages[0]);
    console.log(`💬 ${agent.name} habló (${agent.messages[0].split(' ').length} palabras)`);
  }
  console.log('');

  // Advance round
  dm.nextRound(debate.id);

  // Round 2
  console.log('── Ronda 2: Cross-Examination ──');
  for (const agent of AGENTS) {
    dm.say(debate.id, agent.name, agent.messages[1]);
    console.log(`💬 ${agent.name} respondió (${agent.messages[1].split(' ').length} palabras)`);
  }
  console.log('');

  // Save state
  dm.saveStateNow();

  // Final stats
  const state = dm.getActiveDebate() || debate;
  console.log('══════════════════════════════════════');
  console.log(`📊 Debate: ${state.id}`);
  console.log(`📝 Tema: ${state.topic}`);
  console.log(`👥 Participantes: ${state.participants.length}`);
  console.log(`💬 Mensajes totales: ${state.messages.length}`);
  console.log(`🔄 Ronda: ${state.currentRound}/${state.maxRounds}`);
  console.log(`📡 Ver en: http://localhost:3000/dashboard-v2`);
  console.log(`🌍 Ver en: https://agents.derjermcpswaaaaaa22sssss-xyz.org/dashboard-v2`);
  console.log('══════════════════════════════════════\n');
}

runDebate().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
