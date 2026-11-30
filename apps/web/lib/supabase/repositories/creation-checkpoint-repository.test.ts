import { describe, expect, test, vi } from 'vitest';
import {
  CreationAttemptLimitReached,
  CreationCheckpointReadFailure,
  CreationCheckpointUnavailable,
  createCreationCheckpointRepository,
} from './creation-checkpoint-repository';

const snapshot = {
  version: 1,
  storyId: 'creation',
  revision: 3,
  available: true,
  manifestText: '{}',
  manifestHash: 'a'.repeat(64),
  completedDays: [1, 2, 3],
  harmonyCompleted: false,
  quizAttempts: 1,
  bestQuizScore: 4,
  videoCompleted: false,
};

describe('STORY-007 checkpoint adapter', () => {
  test('reads server progress by traveler and content revision', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: snapshot, error: null });
    const repository = createCreationCheckpointRepository(rpc);

    await expect(repository.read('traveler-a')).resolves.toEqual(snapshot);
    expect(rpc).toHaveBeenCalledWith('read_creation_checkpoints', {
      p_traveler_id: 'traveler-a',
    });
  });

  test('reads only day numbers for the account attempt state', async () => {
    const data = { ...snapshot, consumedDays: [1, 4], answerIndex: 2 };
    const rpc = vi.fn().mockResolvedValue({ data, error: null });
    const repository = createCreationCheckpointRepository(rpc);

    await expect(repository.read('traveler-a')).resolves.toEqual({
      ...snapshot,
      consumedDays: [1, 4],
    });
  });

  test('reports safe TEST-only payload shape and exact checkpoint contract field', async () => {
    vi.stubEnv(
      'NEXT_PUBLIC_SUPABASE_URL',
      'https://wkdvdzfkbwvhyjmamrsg.supabase.co',
    );
    vi.stubGlobal('window', { location: { hostname: 'localhost' } });
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const secretManifestText = 'manifest-content-must-not-be-logged';
    const rpc = vi.fn().mockResolvedValue({
      data: { ...snapshot, manifestText: secretManifestText, consumedDays: null },
      error: null,
      status: 200,
    });

    try {
      await expect(
        createCreationCheckpointRepository(rpc).read('traveler-a'),
      ).rejects.toThrow();
      expect(info).toHaveBeenCalledWith(
        '[creation-checkpoints:test]',
        expect.objectContaining({
          rpcSucceeded: true,
          payloadType: 'object',
          httpStatus: 200,
          fields: expect.arrayContaining(['version', 'consumedDays']),
        }),
      );
      expect(warn).toHaveBeenCalledWith(
        '[creation-checkpoints:test] contract validation failed',
        expect.objectContaining({
          validation: { field: 'consumedDays', reason: 'expected_array' },
        }),
      );
      expect(JSON.stringify([...info.mock.calls, ...warn.mock.calls])).not.toContain(
        secretManifestText,
      );
    } finally {
      info.mockRestore();
      warn.mockRestore();
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });

  test('retains safe HTTP and authorization diagnostics from the checkpoint RPC', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: {
        code: '42501',
        message: 'Creation session unavailable',
      },
      status: 403,
    });

    await expect(
      createCreationCheckpointRepository(rpc).read('traveler-a'),
    ).rejects.toMatchObject<Partial<CreationCheckpointReadFailure>>({
      kind: 'session',
      code: '42501',
      status: 403,
    });
  });

  test('distinguishes an RPC missing from the PostgREST schema cache', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Function not found' },
      status: 404,
    });

    await expect(
      createCreationCheckpointRepository(rpc).read('traveler-a'),
    ).rejects.toMatchObject<Partial<CreationCheckpointUnavailable>>({
      kind: 'rpc-unavailable',
      code: 'PGRST202',
      status: 404,
    });
  });

  test.each([null, [0], [8], [1, 1], ['1']])(
    'rejects invalid attempt state %j',
    async (consumedDays) => {
      const rpc = vi.fn().mockResolvedValue({ data: { ...snapshot, consumedDays }, error: null });
      await expect(createCreationCheckpointRepository(rpc).read('traveler-a')).rejects.toThrow();
    },
  );

  test('sends day and harmony inputs to server validation without local completion', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          version: 1,
          completed: true,
          correct: true,
          day: 4,
          revision: 3,
          reference: 'Gênesis 1:14–19',
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          version: 1,
          completed: false,
          correct: false,
          reference: 'Gênesis 1:1–2:3',
        },
        error: null,
      });
    const repository = createCreationCheckpointRepository(rpc);

    await expect(
      repository.submitDay('traveler-a', 3, 4, 2),
    ).resolves.toMatchObject({
      completed: true,
      revision: 3,
    });
    await expect(
      repository.submitHarmony(
        'traveler-a',
        3,
        [2, 1, 3, 4, 5, 6, 7],
      ),
    ).resolves.toMatchObject({ completed: false, correct: false });
    expect(rpc).toHaveBeenNthCalledWith(1, 'submit_creation_day', {
      p_traveler_id: 'traveler-a',
      p_revision: 3,
      p_day: 4,
      p_answer_index: 2,
    });
    expect(rpc).toHaveBeenNthCalledWith(2, 'submit_creation_harmony', {
      p_traveler_id: 'traveler-a',
      p_revision: 3,
      p_order: [2, 1, 3, 4, 5, 6, 7],
    });
  });

  test('maps the server daily quota response to a recoverable attempt limit', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'P0701', message: 'Creation daily attempt limit reached' },
    });
    const repository = createCreationCheckpointRepository(rpc);

    await expect(repository.submitDay('traveler-a', 3, 1, 2)).rejects.toBeInstanceOf(
      CreationAttemptLimitReached,
    );
  });

  test('keeps quiz retries idempotent with the same operation ID', async () => {
    const quiz = {
      version: 1,
      attemptId: 'attempt-1',
      score: 5,
      total: 5,
      perfect: true,
      revision: 3,
      replayed: true,
    };
    const rpc = vi.fn().mockResolvedValue({ data: quiz, error: null });
    const repository = createCreationCheckpointRepository(rpc);

    await repository.submitQuiz(
      'traveler-a',
      3,
      'attempt-1',
      [2, 1, 3, 2, 3],
    );
    await repository.submitQuiz(
      'traveler-a',
      3,
      'attempt-1',
      [2, 1, 3, 2, 3],
    );
    expect(rpc).toHaveBeenNthCalledWith(2, 'submit_creation_quiz', {
      p_traveler_id: 'traveler-a',
      p_revision: 3,
      p_operation_id: 'attempt-1',
      p_answers: [2, 1, 3, 2, 3],
    });
  });

  test('rejects malformed inputs, malformed snapshots and server errors', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: snapshot, error: null });
    const repository = createCreationCheckpointRepository(rpc);

    await expect(
      repository.submitDay('traveler-a', 3, 8, 1),
    ).rejects.toThrow(RangeError);
    await expect(
      repository.submitHarmony('traveler-a', 3, [1, 2]),
    ).rejects.toThrow(RangeError);
    await expect(
      repository.submitQuiz(
        'traveler-a',
        3,
        '',
        [1, 1, 1, 1, 1],
      ),
    ).rejects.toThrow(TypeError);
    await expect(repository.read('traveler-a')).resolves.toEqual(snapshot);

    rpc.mockRejectedValueOnce(new Error('offline'));
    await expect(repository.read('traveler-a')).rejects.toMatchObject({
      kind: 'network',
      message: 'Não foi possível confirmar o estado oficial dos checkpoints.',
    });

    rpc.mockResolvedValueOnce({
      data: { ...snapshot, completedDays: [1, 1] },
      error: null,
    });
    await expect(repository.read('traveler-a')).rejects.toMatchObject({
      name: 'CreationCheckpointReadFailure',
      kind: 'invalid-response',
      message: 'Não foi possível confirmar o estado oficial dos checkpoints.',
    });
    rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'permission denied', code: '42501' },
    });
    await expect(repository.read('traveler-a')).rejects.toMatchObject({
      name: 'CreationCheckpointReadFailure',
      kind: 'traveler-authorization',
      message: 'Não foi possível confirmar o estado oficial dos checkpoints.',
    });
  });
});
