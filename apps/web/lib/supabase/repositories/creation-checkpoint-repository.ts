/**
 * Client adapter for the local STORY-007 RPC proposal.
 * This module deliberately does not obtain a Supabase client or wire itself into
 * the demo flow. Callers must explicitly inject an RPC function after the
 * versioned database contract has been installed and enabled in TEST.
 */
export type CreationCheckpointSnapshot = {
  version: 1;
  storyId: 'creation';
  revision: number;
  available: boolean;
  manifestText: string | null;
  manifestHash: string | null;
  completedDays: number[];
  consumedDays?: number[];
  harmonyCompleted: boolean;
  quizAttempts: number;
  bestQuizScore: number | null;
  videoCompleted: boolean;
};

export type CreationDayResult = {
  version: 1;
  completed: boolean;
  correct: boolean;
  day?: number;
  revision?: number;
  reference: string;
};

export type CreationHarmonyResult = {
  version: 1;
  completed: boolean;
  correct: boolean;
  revision?: number;
  reference: string;
};

export type CreationQuizResult = {
  version: 1;
  attemptId: string;
  score: 5 | null;
  total: 5;
  perfect: boolean;
  revision: number;
  replayed: boolean;
};

type CreationCheckpointFunction =
  | 'read_creation_checkpoints'
  | 'submit_creation_day'
  | 'submit_creation_harmony'
  | 'submit_creation_quiz';

export type CreationCheckpointRpc = (
  functionName: CreationCheckpointFunction,
  args: {
    p_traveler_id: string;
    p_revision?: number;
    p_day?: number;
    p_answer_index?: number;
    p_order?: number[];
    p_operation_id?: string;
    p_answers?: number[];
  },
) => Promise<{
  data: unknown;
  error: { message: string; code?: string } | null;
  status?: number;
}>;

const asObject = (
  value: unknown,
  operation: string,
): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(
      `Resposta inválida ao ${operation} checkpoints da Criação.`,
    );
  return value as Record<string, unknown>;
};

const asInteger = (value: unknown, name: string, min: number, max: number) => {
  if (
    !Number.isInteger(value) ||
    (value as number) < min ||
    (value as number) > max
  )
    throw new Error(`Resposta inválida: ${name} fora do contrato STORY-007.`);
  return value as number;
};

const asBoolean = (value: unknown, name: string): boolean => {
  if (typeof value !== 'boolean')
    throw new Error(`Resposta inválida: ${name} fora do contrato STORY-007.`);
  return value;
};

const parseSnapshot = (value: unknown): CreationCheckpointSnapshot => {
  const row = asObject(value, 'ler');
  if (
    row.version !== 1 ||
    row.storyId !== 'creation' ||
    !Array.isArray(row.completedDays)
  )
    throw new Error('Resposta inválida ao retomar checkpoints da Criação.');
  const manifestText = row.manifestText;
  const manifestHash = row.manifestHash;
  if (
    (manifestText !== null && typeof manifestText !== 'string') ||
    (typeof manifestText === 'string' && manifestText.length > 65536)
  )
    throw new Error('Invalid creation manifest content');
  if (
    manifestHash !== null &&
    (typeof manifestHash !== 'string' || !/^[a-f0-9]{64}$/.test(manifestHash))
  )
    throw new Error('Invalid creation manifest identity');
  const available = asBoolean(row.available, 'available');
  if (available && (typeof manifestText !== 'string' || !manifestHash))
    throw new Error('Published creation manifest is missing');
  const completedDays = row.completedDays.map((day) =>
    asInteger(day, 'completedDays', 1, 7),
  );
  if (completedDays.some((day, index) => day !== index + 1))
    throw new Error(
      'Resposta inválida: dias fora da sequ?ncia no contrato STORY-007.',
    );
  const consumedDays = row.consumedDays;
  if (consumedDays !== undefined && !Array.isArray(consumedDays))
    throw new Error('Invalid creation attempt state');
  const parsedConsumedDays = consumedDays?.map((day) =>
    asInteger(day, 'consumedDays', 1, 7),
  );
  if (parsedConsumedDays && new Set(parsedConsumedDays).size !== parsedConsumedDays.length)
    throw new Error('Invalid creation attempt state');
  return {
    version: 1,
    storyId: 'creation',
    manifestText,
    manifestHash,
    revision: asInteger(row.revision, 'revision', 1, Number.MAX_SAFE_INTEGER),
    available,
    completedDays,
    ...(parsedConsumedDays === undefined ? {} : { consumedDays: parsedConsumedDays }),
    harmonyCompleted: asBoolean(row.harmonyCompleted, 'harmonyCompleted'),
    quizAttempts: asInteger(
      row.quizAttempts,
      'quizAttempts',
      0,
      Number.MAX_SAFE_INTEGER,
    ),
    bestQuizScore:
      row.bestQuizScore === null
        ? null
        : asInteger(row.bestQuizScore, 'bestQuizScore', 0, 5),
    videoCompleted: asBoolean(row.videoCompleted, 'videoCompleted'),
  };
};

const parseDayResult = (value: unknown): CreationDayResult => {
  const row = asObject(value, 'registrar');
  if (row.version !== 1 || typeof row.reference !== 'string')
    throw new Error('Resposta inválida ao registrar checkpoint diário.');
  const completed = asBoolean(row.completed, 'completed');
  const correct = asBoolean(row.correct, 'correct');
  if (
    completed &&
    (!correct || row.day === undefined || row.revision === undefined)
  )
    throw new Error('Resposta inconsistente ao registrar checkpoint diário.');
  return {
    version: 1,
    completed,
    correct,
    ...(row.day === undefined ? {} : { day: asInteger(row.day, 'day', 1, 7) }),
    ...(row.revision === undefined
      ? {}
      : {
          revision: asInteger(
            row.revision,
            'revision',
            1,
            Number.MAX_SAFE_INTEGER,
          ),
        }),
    reference: row.reference,
  };
};

const parseHarmonyResult = (value: unknown): CreationHarmonyResult => {
  const row = asObject(value, 'registrar');
  if (row.version !== 1 || typeof row.reference !== 'string')
    throw new Error('Resposta inválida ao registrar Harmonia da Criação.');
  const completed = asBoolean(row.completed, 'completed');
  const correct = asBoolean(row.correct, 'correct');
  if (completed && (!correct || row.revision === undefined))
    throw new Error('Resposta inconsistente ao registrar Harmonia da Criação.');
  return {
    version: 1,
    completed,
    correct,
    ...(row.revision === undefined
      ? {}
      : {
          revision: asInteger(
            row.revision,
            'revision',
            1,
            Number.MAX_SAFE_INTEGER,
          ),
        }),
    reference: row.reference,
  };
};

const parseQuizResult = (value: unknown): CreationQuizResult => {
  const row = asObject(value, 'registrar');
  if (row.version !== 1 || typeof row.attemptId !== 'string' || row.total !== 5)
    throw new Error('Resposta inválida ao registrar tentativa do quiz.');
  const perfect = asBoolean(row.perfect, 'perfect');
  const score = perfect ? 5 : null;
  if (row.score !== score)
    throw new Error('Resposta inconsistente ao registrar tentativa do quiz.');
  return {
    version: 1,
    attemptId: row.attemptId,
    score,
    total: 5,
    perfect,
    revision: asInteger(row.revision, 'revision', 1, Number.MAX_SAFE_INTEGER),
    replayed: asBoolean(row.replayed, 'replayed'),
  };
};

export type CreationCheckpointReadFailureKind =
  | 'rpc-unavailable'
  | 'revision-unavailable'
  | 'session'
  | 'traveler-authorization'
  | 'network'
  | 'http'
  | 'invalid-response';

export class CreationCheckpointReadFailure extends Error {
  readonly code?: string;
  readonly status?: number;
  readonly kind: CreationCheckpointReadFailureKind;

  constructor(source: unknown, forcedKind?: CreationCheckpointReadFailureKind) {
    const value =
      source && typeof source === 'object'
        ? (source as Record<string, unknown>)
        : undefined;
    const code = typeof value?.code === 'string' ? value.code : undefined;
    const status =
      typeof value?.status === 'number' && value.status >= 100
        ? value.status
        : undefined;
    const message = typeof value?.message === 'string' ? value.message : '';
    const normalizedMessage = message.toLowerCase();
    const kind =
      forcedKind ??
      (code === 'PGRST202'
        ? 'rpc-unavailable'
        : code === '42501' && message === 'Creation session unavailable'
          ? 'session'
          : code === '42501'
            ? 'traveler-authorization'
            : status === 401 || code === 'PGRST301'
              ? 'session'
              : source instanceof TypeError ||
                  /network|fetch|connection/.test(normalizedMessage)
                ? 'network'
                : /jwt|session|token/.test(normalizedMessage)
                  ? 'session'
                : status !== undefined
                  ? 'http'
                  : 'invalid-response');

    super('Não foi possível confirmar o estado oficial dos checkpoints.');
    this.name = 'CreationCheckpointReadFailure';
    this.kind = kind;
    if (code) this.code = code;
    if (status !== undefined) this.status = status;
  }
}

export class CreationCheckpointUnavailable extends CreationCheckpointReadFailure {
  constructor(source?: unknown) {
    super(source, 'rpc-unavailable');
    this.name = 'CreationCheckpointUnavailable';
  }
}
export class CreationAttemptLimitReached extends Error {}

export const createCreationCheckpointRepository = (
  rpc: CreationCheckpointRpc,
) => {
  const invoke = async (
    functionName: CreationCheckpointFunction,
    args: Parameters<CreationCheckpointRpc>[1],
  ) => {
    const result = await rpc(functionName, args);
    if (
      functionName === 'read_creation_checkpoints' &&
      result.error?.code === 'PGRST202'
    )
      throw new CreationCheckpointUnavailable({
        ...result.error,
        status: result.status,
      });
    if (result.error?.code === 'P0701')
      throw new CreationAttemptLimitReached();
    if (result.error && functionName === 'read_creation_checkpoints')
      throw new CreationCheckpointReadFailure({
        ...result.error,
        status: result.status,
      });
    if (result.error)
      throw new Error(`STORY-007 ${functionName}: ${result.error.message}`);
    return result.data;
  };

  return {
    async read(travelerId: string): Promise<CreationCheckpointSnapshot> {
      try {
        return parseSnapshot(
          await invoke('read_creation_checkpoints', {
            p_traveler_id: travelerId,
          }),
        );
      } catch (error) {
        if (error instanceof CreationCheckpointReadFailure) throw error;
        throw new CreationCheckpointReadFailure(error);
      }
    },
    async submitDay(
      travelerId: string,
      revision: number,
      day: number,
      answerIndex: number,
    ): Promise<CreationDayResult> {
      if (!Number.isInteger(day) || day < 1 || day > 7)
        throw new RangeError('day deve estar entre 1 e 7.');
      if (!Number.isInteger(answerIndex) || answerIndex < 1 || answerIndex > 5)
        throw new RangeError('answerIndex deve estar entre 1 e 5.');
      return parseDayResult(
        await invoke('submit_creation_day', {
          p_traveler_id: travelerId,
          p_revision: revision,
          p_day: day,
          p_answer_index: answerIndex,
        }),
      );
    },
    async submitHarmony(
      travelerId: string,
      revision: number,
      order: number[],
    ): Promise<CreationHarmonyResult> {
      if (
        order.length !== 7 ||
        order.some((day) => !Number.isInteger(day) || day < 1 || day > 7)
      )
        throw new RangeError('order deve conter sete posições entre 1 e 7.');
      return parseHarmonyResult(
        await invoke('submit_creation_harmony', {
          p_traveler_id: travelerId,
          p_revision: revision,
          p_order: order,
        }),
      );
    },
    async submitQuiz(
      travelerId: string,
      revision: number,
      operationId: string,
      answers: number[],
    ): Promise<CreationQuizResult> {
      if (!operationId.trim())
        throw new TypeError('operationId é obrigatório para idempotência.');
      if (
        answers.length !== 5 ||
        answers.some(
          (answer) => !Number.isInteger(answer) || answer < 1 || answer > 3,
        )
      )
        throw new RangeError(
          'answers deve conter cinco alternativas entre 1 e 3.',
        );
      return parseQuizResult(
        await invoke('submit_creation_quiz', {
          p_traveler_id: travelerId,
          p_revision: revision,
          p_operation_id: operationId,
          p_answers: answers,
        }),
      );
    },
  };
};
