import React, { useState, useEffect } from 'react';
import { FaStar, FaRegStar, FaUser } from 'react-icons/fa';
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from './Firebase';
import './ReviewSection.css';

export default function ReviewSection({ category }) {
  const [reviews, setReviews] = useState([]);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const collectionName = `${category}_reviews`;

  useEffect(() => {
    fetchReviews();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, [category]);

  const fetchReviews = async () => {
    try {
      const q = query(collection(db, collectionName), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      setReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reviewText.trim() || reviewRating === 0 || !currentUser) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, collectionName), {
        text: reviewText.trim(),
        rating: reviewRating,
        userName: currentUser.displayName || 'Traveler',
        userId: currentUser.uid,
        createdAt: serverTimestamp()
      });
      setReviewText('');
      setReviewRating(0);
      fetchReviews();
    } catch (error) {
      console.error('Error submitting review:', error);
      alert('Failed to submit review.');
    }
    setSubmitting(false);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Just now';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : 0;

  const categoryLabels = {
    flight: 'Flight',
    hotel: 'Hotel',
    package: 'Package'
  };
  const label = categoryLabels[category] || 'Travel';

  return (
    <div className="rv-section">
      <div className="rv-header">
        <h3 className="rv-title">{label} Reviews</h3>
        <p className="rv-subtitle">Share your {label.toLowerCase()} booking experience</p>
        {reviews.length > 0 && (
          <div className="rv-summary">
            <FaStar className="rv-summary-star" />
            <span className="rv-avg">{avgRating}</span>
            <span className="rv-count">({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
          </div>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="rv-form">
        <div className="rv-form-top">
          <div className="rv-avatar">
            {currentUser ? (currentUser.displayName?.charAt(0)?.toUpperCase() || 'T') : <FaUser />}
          </div>
          <div className="rv-form-info">
            <p className="rv-form-name">
              {currentUser ? (currentUser.displayName || 'Traveler') : 'Log in to review'}
            </p>
            <div className="rv-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`rv-star-btn ${star <= (hoverRating || reviewRating) ? 'filled' : ''}`}
                  onClick={() => currentUser && setReviewRating(star)}
                  onMouseEnter={() => currentUser && setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {star <= (hoverRating || reviewRating) ? <FaStar /> : <FaRegStar />}
                </span>
              ))}
            </div>
          </div>
        </div>
        <textarea
          className="rv-textarea"
          placeholder={currentUser ? `How was your ${label.toLowerCase()} experience?` : 'Please log in to leave a review'}
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          rows={3}
          disabled={!currentUser}
        />
        <button
          type="submit"
          className="rv-submit"
          disabled={!currentUser || !reviewText.trim() || reviewRating === 0 || submitting}
        >
          {submitting ? 'Posting...' : 'Post Review'}
        </button>
      </form>

      {/* List */}
      {reviews.length > 0 ? (
        <div className="rv-list">
          {reviews.map((review) => (
            <div className="rv-card" key={review.id}>
              <div className="rv-card-top">
                <div className="rv-card-avatar">
                  {review.userName?.charAt(0)?.toUpperCase() || 'T'}
                </div>
                <div className="rv-card-info">
                  <span className="rv-card-name">{review.userName}</span>
                  <span className="rv-card-date">{formatDate(review.createdAt)}</span>
                </div>
                <div className="rv-stars rv-stars-small">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span key={star} className={`rv-star-display ${star <= review.rating ? 'filled' : ''}`}>
                      {star <= review.rating ? <FaStar /> : <FaRegStar />}
                    </span>
                  ))}
                </div>
              </div>
              <p className="rv-card-text">{review.text}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="rv-empty">
          <p>No reviews yet. Be the first to share your experience! ✈️</p>
        </div>
      )}
    </div>
  );
}
