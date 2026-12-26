import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => vi.fn());
const site = vi.hoisted(() => ({ evaluationHeartbeat: vi.fn(), saveEvaluationAnswer: vi.fn(), challengeHeartbeat: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc } }));
vi.mock('@/app/actions/evaluations', () => site);
vi.mock('@/app/actions/challenges', () => site);

import { beatChallenge, beatEvaluation, saveAnswer } from '../lib/evaluation-live';

describe('battements et enregistrements d’une évaluation', () => {
  beforeEach(() => vi.resetAllMocks());

  it('vont droit à la base quand elle répond', async () => {
    rpc.mockResolvedValueOnce({ data: { locked: true, status: 'en_cours', evaluationStatus: 'ouverte', lockReason: 'onglet' }, error: null });
    expect(await beatEvaluation('a')).toEqual({ ok: true, locked: true, status: 'en_cours', evaluationStatus: 'ouverte', lockReason: 'onglet' });
    rpc.mockResolvedValueOnce({ data: '2026-12-26T10:00:00Z', error: null });
    expect(await saveAnswer('a', 'ex-1', 'x = 1')).toEqual({ ok: true, savedAt: '2026-12-26T10:00:00Z' });
    expect(rpc).toHaveBeenLastCalledWith('eval_save_answer', { p_attempt: 'a', p_exercise: 'ex-1', p_code: 'x = 1' });
    expect(site.evaluationHeartbeat).not.toHaveBeenCalled();
    expect(site.saveEvaluationAnswer).not.toHaveBeenCalled();
  });

  it('repassent par le site si la base refuse ou ne répond pas : aucun code perdu', async () => {
    site.saveEvaluationAnswer.mockResolvedValue({ ok: true, savedAt: 'site' });
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'JWT expired' } });
    expect(await saveAnswer('a', 'ex-1', 'x = 1')).toEqual({ ok: true, savedAt: 'site' });
    rpc.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    expect(await saveAnswer('a', 'ex-1', 'x = 2')).toEqual({ ok: true, savedAt: 'site' });
    expect(site.saveEvaluationAnswer).toHaveBeenLastCalledWith('a', 'ex-1', 'x = 2');
    site.challengeHeartbeat.mockResolvedValue({ ok: false, error: 'Connexion perdue.' });
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'réseau' } });
    expect(await beatChallenge('d')).toEqual({ ok: false, error: 'Connexion perdue.' });
  });
});
