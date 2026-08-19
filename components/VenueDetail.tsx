'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Venue, EventRow, CommentRow } from '@/lib/database.types';
import { formatLaDate, isLaToday } from '@/lib/la-time';
import { useUser } from '@/hooks/useUser';
import { AuthGate } from '@/components/AuthGate';

type DetailResponse = {
  venue: Venue & { openNow: boolean | null };
  tonightEvents: EventRow[];
  upvotes: number;
  downvotes: number;
};

type VoteState = 'up' | 'down' | null;

export function VenueDetail({ venueId, onClose }: { venueId: string; onClose: () => void }) {
  const { user } = useUser();
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [showArchive, setShowArchive] = useState(false);
  const [vote, setVote] = useState<VoteState>(null);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [commentError, setCommentError] = useState('');

  const loadComments = useCallback(async (archive: boolean) => {
    const res = await fetch(`/api/venues/${venueId}/comments?archive=${archive}`);
    const json = await res.json();
    setComments(json.comments ?? []);
  }, [venueId]);

  useEffect(() => {
    fetch(`/api/venues/${venueId}`)
      .then((r) => r.json())
      .then((json) => setDetail(json));
    loadComments(false);
  }, [venueId, loadComments]);

  function toggleArchive() {
    const next = !showArchive;
    setShowArchive(next);
    loadComments(next);
  }

  async function castVote(type: 'up' | 'down') {
    if (!user) return;
    const next = vote === type ? null : type;
    setVote(next);
    await fetch(`/api/venues/${venueId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vote_type: next }),
    });
    fetch(`/api/venues/${venueId}`).then((r) => r.json()).then(setDetail);
  }

  async function postComment() {
    if (!commentText.trim() || posting) return;
    setPosting(true);
    setCommentError('');
    const res = await fetch(`/api/venues/${venueId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: commentText.trim() }),
    });
    const json = await res.json();
    setPosting(false);
    if (!res.ok) {
      setCommentError(json.error ?? 'Could not post comment');
      return;
    }
    setCommentText('');
    if (!showArchive) loadComments(false);
  }

  async function flagComment(id: string) {
    await fetch(`/api/comments/${id}/flag`, { method: 'POST' });
    loadComments(showArchive);
  }

  if (!detail) {
    return (
      <div className="fixed inset-0 max-w-[430px] mx-auto bg-bg z-50">
        <div className="px-[18px] py-6 text-xs text-text-dim uppercase tracking-wide">Loading…</div>
      </div>
    );
  }

  const { venue, tonightEvents } = detail;

  return (
    <div className="fixed inset-0 max-w-[430px] mx-auto bg-bg z-50 overflow-y-auto">
      <div className="px-[18px] py-4 border-b border-line relative">
        <button
          onClick={onClose}
          className="text-[11px] text-text-dim uppercase tracking-wide mb-3.5 inline-block"
        >
          ← back
        </button>
        <div className="font-display text-[38px] leading-none">{venue.name}</div>
        <a
          className="text-[11px] text-text-dim mt-1.5 block underline underline-offset-2"
          href={`https://maps.google.com/?q=${encodeURIComponent(venue.address)}`}
          target="_blank"
          rel="noreferrer"
        >
          {venue.address}
        </a>
        <div className="flex gap-4 mt-2.5 text-[10px] text-text-dim uppercase tracking-wide">
          <span>{venue.hours ?? '—'}</span>
          <span>{venue.cover ?? '—'}</span>
          <span>{venue.neighborhood}</span>
        </div>
      </div>

      <div className="flex gap-2 px-[18px] py-3.5 border-b border-line">
        <button
          onClick={() => castVote('up')}
          className={`flex-1 py-2.5 text-center border rounded-sm text-[11px] uppercase tracking-wide transition-colors ${
            vote === 'up' ? 'border-green text-green' : 'border-line'
          }`}
        >
          ▲ Recommend ({detail.upvotes})
        </button>
        <button
          onClick={() => castVote('down')}
          className={`flex-1 py-2.5 text-center border rounded-sm text-[11px] uppercase tracking-wide transition-colors ${
            vote === 'down' ? 'border-red text-red' : 'border-line'
          }`}
        >
          ▼ Skip it ({detail.downvotes})
        </button>
      </div>
      {!user && (
        <div className="px-[18px] pt-2 text-[10px] text-text-faint uppercase tracking-wide">
          Sign in below to vote
        </div>
      )}

      <div className="text-[10px] text-text-faint uppercase tracking-widest px-[18px] pt-3.5 pb-1.5">
        Tonight&apos;s lineup
      </div>
      <div className="px-[18px] pb-2.5 text-xs leading-relaxed text-text-dim">
        {tonightEvents.length > 0 ? (
          tonightEvents.map((e) => (
            <div key={e.id} className="mb-2">
              <b className="text-text font-semibold">{e.title}</b>
              {e.start_time ? ` — doors ${e.start_time}` : ''}
              {e.cover ? `, ${e.cover}` : ''}
              {e.description ? <div className="mt-0.5">{e.description}</div> : null}
            </div>
          ))
        ) : (
          <i>Nothing posted yet — be the first to drop it.</i>
        )}
      </div>

      <div className="text-[10px] text-text-faint uppercase tracking-widest px-[18px] pt-3.5 pb-1.5">
        Comments {showArchive ? '· archive' : '· resets at midnight'}
      </div>
      <div>
        {comments.length === 0 && (
          <div className="px-[18px] py-3 text-[11px] text-text-faint">No comments yet.</div>
        )}
        {comments.map((c) => (
          <div key={c.id} className="px-[18px] py-2.5 border-b border-[#1a1a1a]">
            <div className="flex justify-between text-[10px] text-text-faint uppercase tracking-wide">
              <span>@{c.profiles?.handle ?? 'local'}</span>
              <div className="flex items-center gap-2">
                <span>
                  {showArchive && !isLaToday(c.comment_date)
                    ? formatLaDate(c.comment_date)
                    : new Date(c.created_at).toLocaleTimeString('en-US', {
                        timeZone: 'America/Los_Angeles',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                </span>
                {user && user.id !== c.user_id && (
                  <button onClick={() => flagComment(c.id)} className="hover:text-red">
                    flag
                  </button>
                )}
              </div>
            </div>
            <div className="text-xs mt-1 text-text">{c.body}</div>
          </div>
        ))}
      </div>

      <div
        onClick={toggleArchive}
        className="mx-[18px] my-2.5 text-[10px] text-text-dim uppercase tracking-wide text-center py-2 border border-dashed border-line cursor-pointer"
      >
        {showArchive ? '← Back to tonight' : 'View past nights →'}
      </div>

      {user ? (
        <div className="flex gap-2 px-[18px] py-3 sticky bottom-0 bg-bg border-t border-line">
          <input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value.slice(0, 280))}
            placeholder="Drop a comment (280 char max)"
            className="flex-1 bg-bg-card border border-line text-text px-2.5 py-2 text-xs rounded-sm"
            onKeyDown={(e) => e.key === 'Enter' && postComment()}
          />
          <button
            onClick={postComment}
            disabled={posting || !commentText.trim()}
            className="bg-red text-white px-3.5 text-[11px] uppercase tracking-wide rounded-sm disabled:opacity-50"
          >
            Post
          </button>
        </div>
      ) : (
        <AuthGate prompt="Sign in to comment" />
      )}
      {commentError && <div className="px-[18px] pb-3 text-[10px] text-red">{commentError}</div>}
    </div>
  );
}
