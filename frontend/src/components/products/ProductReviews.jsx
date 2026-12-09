import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import RatingStars from '../common/RatingStars';
import PrivacyNotice from '../common/PrivacyNotice';
import { requestAuthJson } from '../../services/authService';
import { fetchProductReviews } from '../../services/productService';
import './ProductReviews.css';

const stars = [1, 2, 3, 4, 5];
const starLabel = value => value === 1 ? '1 estrella' : `${value} estrellas`;
const formatNumber = new Intl.NumberFormat('es-ES');
const formatDate = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' });

export default function ProductReviews({ id, user, onSummary }) {
  const [page, setPage] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [hasReview, setHasReview] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const endpoint = `reviews/${encodeURIComponent(id)}`;
  const userId = user?.id;

  useEffect(() => {
    const controller = new AbortController();
    setLoadError('');
    fetchProductReviews(id, 0, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setPage(result);
      onSummary(id, result.summary);
    }).catch(error => {
      if (!controller.signal.aborted) setLoadError(error.message);
    });
    return () => controller.abort();
  }, [id, refresh, onSummary]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    setReady(false);
    requestAuthJson(endpoint, undefined, controller.signal).then(({ review }) => {
      if (controller.signal.aborted) return;
      setHasReview(Boolean(review));
      setRating(review?.rating ?? 0);
      setComment(review?.comment ?? '');
      setReady(true);
    }).catch(error => {
      if (!controller.signal.aborted) setFeedback({ error: true, text: error.message });
    });
    return () => controller.abort();
  }, [endpoint, userId]);

  async function loadMore() {
    setLoadingMore(true);
    setLoadError('');
    try {
      const next = await fetchProductReviews(id, page.nextOffset);
      setPage(current => ({ ...next, reviews: [...current.reviews, ...next.reviews] }));
      onSummary(id, next.summary);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoadingMore(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await requestAuthJson(endpoint, { rating, comment });
      setHasReview(true);
      setFeedback({ text: 'Tu valoración se ha guardado.' });
      setRefresh(current => current + 1);
    } catch (error) {
      setFeedback({ error: true, text: error.message });
    } finally {
      setSaving(false);
    }
  }

  const summary = page?.summary;
  return (
    <section className="product-reviews" aria-labelledby="product-reviews-title">
      <div className="product-reviews__summary">
        <h2 id="product-reviews-title">Valoraciones y reseñas</h2>
        {summary && (
          <>
            <RatingStars rating={summary.rating} reviewsCount={summary.reviewsCount} />
            <p>{formatNumber.format(summary.reviewsCount)} {summary.reviewsCount === 1 ? 'valoración' : 'valoraciones'}</p>
            <ul className="product-reviews__distribution">
              {[...stars].reverse().map(value => {
                const count = summary.distribution[value - 1];
                const percent = summary.reviewsCount ? Math.round(count * 100 / summary.reviewsCount) : 0;
                return (
                  <li key={value}>
                    <span>{starLabel(value)}</span>
                    <meter min="0" max="100" value={percent} aria-label={starLabel(value)} />
                    <span>{percent} %</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {!page && !loadError && <p role="status">Cargando valoraciones…</p>}
      </div>
      <div className="product-reviews__content">
        {user ? (
          <form onSubmit={submit} className="product-reviews__form">
            <fieldset disabled={!ready || saving || loadingMore}>
              <legend>{hasReview ? 'Edita tu valoración' : 'Valora este producto'}</legend>
              <div className="product-reviews__picker">
                {stars.map(value => (
                  <label key={value}>
                    <input type="radio" name="rating" value={value} required
                      aria-label={starLabel(value)} checked={rating === value}
                      onChange={() => setRating(value)} />
                    <Star size={26} fill={value <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
                  </label>
                ))}
              </div>
              <label htmlFor="review-comment">Comentario (opcional)</label>
              <textarea id="review-comment" rows={3} maxLength={1000} value={comment}
                onChange={event => setComment(event.target.value)} />
              <PrivacyNotice>Tu reseña, nombre de pila y fecha serán públicos si publicas un comentario.</PrivacyNotice>
              <button type="submit" className="btn btn-primary">
                {saving ? 'Guardando…' : 'Guardar valoración'}
              </button>
            </fieldset>
            {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
          </form>
        ) : user === null && <p><Link to="/acceso">Inicia sesión</Link> para valorar este producto.</p>}
        <h3>Comentarios</h3>
        <p>Las reseñas proceden de cuentas registradas. CoreByte no verifica que hayan comprado el producto.</p>
        {page && !page.reviews.length && <p>Todavía no hay comentarios.</p>}
        {page?.reviews.map((review, index) => (
          <article className="product-reviews__comment" key={index}>
            <header className="product-reviews__byline">
              <span className="product-reviews__avatar" aria-hidden="true">
                {Array.from(review.author)[0]?.toLocaleUpperCase('es-ES')}
              </span>
              <strong>{review.author}</strong>
            </header>
            <div className="product-reviews__headline">
              <span className="product-reviews__stars" role="img" aria-label={`${review.rating} de 5 estrellas`}>
                {stars.map(value => (
                  <Star key={value} size={16} fill={value <= review.rating ? 'currentColor' : 'none'} aria-hidden="true" />
                ))}
              </span>
            </div>
            <time dateTime={review.updatedAt}>{formatDate.format(new Date(review.updatedAt))}</time>
            {review.comment && <p>{review.comment}</p>}
          </article>
        ))}
        {page?.nextOffset != null && (
          <button type="button" className="btn btn-outline" onClick={loadMore} disabled={loadingMore || saving}>
            {loadingMore ? 'Cargando…' : 'Ver más comentarios'}
          </button>
        )}
        {loadError && (
          <div role="alert">
            <p>{loadError}</p>
            {!page && <button type="button" className="btn btn-outline" onClick={() => setRefresh(value => value + 1)}>Reintentar</button>}
          </div>
        )}
      </div>
    </section>
  );
}
