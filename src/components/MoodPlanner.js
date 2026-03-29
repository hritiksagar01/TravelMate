import React, { useState, useEffect } from 'react';
import { FaPlane, FaHotel, FaArrowRight, FaStar, FaMapMarkerAlt, FaTicketAlt, FaClock, FaRegStar, FaUser } from 'react-icons/fa';
import { HiSparkles } from 'react-icons/hi2';
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from './Firebase';
import axios from 'axios';
import './MoodPlanner.css';

export default function MoodPlanner() {
  const [keywords, setKeywords] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [budget, setBudget] = useState('medium');
  const [scene, setScene] = useState('');
  const [rooms, setRooms] = useState(1);
  const [searched, setSearched] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState([]);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const scenes = [
    { value: '', label: 'Any', emoji: '✨' },
    { value: 'beach', label: 'Beach', emoji: '🏖️' },
    { value: 'mountain', label: 'Mountain', emoji: '⛰️' },
    { value: 'urban', label: 'City', emoji: '🏙️' },
    { value: 'adventure', label: 'Adventure', emoji: '🌋' },
    { value: 'relax', label: 'Relax', emoji: '🧘' },
    { value: 'historical', label: 'Heritage', emoji: '🏛️' }
  ];

  const budgets = [
    { value: 'low', label: 'Budget', sub: '< ₹10k' },
    { value: 'medium', label: 'Comfort', sub: '₹10k–25k' },
    { value: 'high', label: 'Luxury', sub: '> ₹25k' }
  ];

  // Load reviews & auth state on mount
  useEffect(() => {
    fetchReviews();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  const fetchReviews = async () => {
    try {
      const q = query(collection(db, 'package_reviews'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const reviewsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setReviews(reviewsData);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewText.trim() || reviewRating === 0) return;
    if (!currentUser) {
      alert('Please log in to submit a review.');
      return;
    }

    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'package_reviews'), {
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
      alert('Failed to submit review. Please try again.');
    }
    setSubmittingReview(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSearched(true);
    try {
      const fullKeywords = `${budget} budget ${scene} ${rooms} rooms ${keywords}`.trim();
      const response = await axios.post('http://localhost:5000/api/package/ai-package', { keywords: fullKeywords });
      console.log('API response:', response.data);
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error:', error);
      setRecommendations([]);
    }
    setLoading(false);
  };

  const getPlacesTotal = (places) => {
    if (!places || !Array.isArray(places)) return 0;
    return places.reduce((sum, p) => sum + (p.ticketPrice || p.ticket_price || 0), 0);
  };

  const StarRating = ({ rating, interactive, onRate, onHover, hoverVal }) => {
    return (
      <div className="mp-stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`mp-star-icon ${star <= (hoverVal || rating) ? 'filled' : ''} ${interactive ? 'interactive' : ''}`}
            onClick={() => interactive && onRate && onRate(star)}
            onMouseEnter={() => interactive && onHover && onHover(star)}
            onMouseLeave={() => interactive && onHover && onHover(0)}
          >
            {star <= (hoverVal || rating) ? <FaStar /> : <FaRegStar />}
          </span>
        ))}
      </div>
    );
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Just now';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="mood-planner">
      {/* Header */}
      <div className="mp-header">
        <div className="mp-header-icon">
          <HiSparkles />
        </div>
        <h2 className="mp-title">AI Travel Planner</h2>
        <p className="mp-subtitle">Tell us your mood, we'll plan your entire trip</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mp-form">
        <div className="mp-section">
          <label className="mp-label">What's your vibe?</label>
          <div className="mp-scene-grid">
            {scenes.map((s) => (
              <button
                type="button"
                key={s.value}
                className={`mp-scene-chip ${scene === s.value ? 'active' : ''}`}
                onClick={() => setScene(s.value)}
              >
                <span className="mp-scene-emoji">{s.emoji}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mp-section">
          <label className="mp-label">Budget range</label>
          <div className="mp-budget-grid">
            {budgets.map((b) => (
              <button
                type="button"
                key={b.value}
                className={`mp-budget-card ${budget === b.value ? 'active' : ''}`}
                onClick={() => setBudget(b.value)}
              >
                <span className="mp-budget-name">{b.label}</span>
                <span className="mp-budget-range">{b.sub}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mp-row">
          <div className="mp-field">
            <label className="mp-label" htmlFor="mp-rooms">Rooms</label>
            <div className="mp-stepper">
              <button type="button" className="mp-step-btn" onClick={() => setRooms(Math.max(1, rooms - 1))}>−</button>
              <span className="mp-step-value">{rooms}</span>
              <button type="button" className="mp-step-btn" onClick={() => setRooms(Math.min(5, rooms + 1))}>+</button>
            </div>
          </div>
          <div className="mp-field mp-field-grow">
            <label className="mp-label" htmlFor="mp-keywords">Extra preferences</label>
            <input
              id="mp-keywords"
              type="text"
              className="mp-input"
              placeholder="e.g. romantic, family, honeymoon..."
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="mp-submit" disabled={loading}>
          {loading ? (
            <>
              <span className="mp-spinner"></span>
              Finding perfect packages...
            </>
          ) : (
            <>
              <HiSparkles /> Get AI Recommendations
            </>
          )}
        </button>
      </form>

      {/* Loading */}
      {loading && (
        <div className="mp-loading">
          <div className="mp-loading-dots">
            <span></span><span></span><span></span>
          </div>
          <p>Our AI is crafting personalized packages for you...</p>
        </div>
      )}

      {/* Empty */}
      {!loading && searched && recommendations.length === 0 && (
        <div className="mp-empty">
          <p>😔 No packages found. Try adjusting your preferences or check if the backend is running.</p>
        </div>
      )}

      {/* Results */}
      {!loading && recommendations.length > 0 && (
        <div className="mp-results fade-in">
          <h3 className="mp-results-title">
            <FaStar className="mp-star" /> Curated for You
          </h3>
          <div className="mp-cards-grid">
            {recommendations.map((pkg, index) => (
              <div className="mp-card" key={index} style={{ animationDelay: `${index * 0.15}s` }}>
                <div className="mp-card-badge">
                  {index === 0 ? '✨ Best Match' : index === 1 ? '💎 Great Value' : '🏆 Top Pick'}
                </div>
                <h4 className="mp-card-title">{pkg.packageName}</h4>

                {/* Flight */}
                <div className="mp-card-section">
                  <div className="mp-card-icon-row">
                    <FaPlane className="mp-icon flight" />
                    <span className="mp-card-section-title">Flight</span>
                  </div>
                  <div className="mp-card-detail">
                    <span className="mp-airline">{pkg.flight?.airline}</span>
                    <div className="mp-route">
                      <span>{pkg.flight?.from}</span>
                      <FaArrowRight className="mp-arrow" />
                      <span>{pkg.flight?.to}</span>
                    </div>
                    <span className="mp-price-small">₹{pkg.flight?.price?.toLocaleString()}</span>
                  </div>
                </div>

                <div className="mp-card-divider"></div>

                {/* Hotel */}
                <div className="mp-card-section">
                  <div className="mp-card-icon-row">
                    <FaHotel className="mp-icon hotel" />
                    <span className="mp-card-section-title">Hotel</span>
                  </div>
                  <div className="mp-card-detail">
                    <span className="mp-hotel-name">{pkg.hotel?.name}</span>
                    <div className="mp-location">
                      <FaMapMarkerAlt className="mp-loc-icon" />
                      <span>{pkg.hotel?.location}</span>
                      <span className="mp-rooms-badge">{pkg.hotel?.rooms || rooms} room{(pkg.hotel?.rooms || rooms) > 1 ? 's' : ''}</span>
                    </div>
                    <span className="mp-price-small">₹{pkg.hotel?.price?.toLocaleString()}</span>
                  </div>
                </div>

                {/* Places */}
                {pkg.places && pkg.places.length > 0 && (
                  <>
                    <div className="mp-card-divider"></div>
                    <div className="mp-card-section">
                      <div className="mp-card-icon-row">
                        <FaTicketAlt className="mp-icon places" />
                        <span className="mp-card-section-title">Places to Visit</span>
                        <span className="mp-places-count">{pkg.places.length} attractions</span>
                      </div>
                      <div className="mp-places-list">
                        {pkg.places.map((place, i) => (
                          <div className="mp-place-item" key={i}>
                            <div className="mp-place-info">
                              <span className="mp-place-name">{place.name}</span>
                              <div className="mp-place-meta">
                                {place.type && <span className="mp-place-type">{place.type}</span>}
                                {place.duration && (
                                  <span className="mp-place-duration">
                                    <FaClock className="mp-clock" /> {place.duration}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="mp-place-price">
                              {(place.ticketPrice || place.ticket_price) > 0
                                ? `₹${(place.ticketPrice || place.ticket_price)?.toLocaleString()}`
                                : 'Free'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <div className="mp-card-divider"></div>
                <p className="mp-rationale">{pkg.rationale}</p>

                {/* Footer */}
                <div className="mp-card-footer">
                  <div className="mp-total">
                    <span className="mp-total-label">Total Package</span>
                    <span className="mp-total-price">₹{pkg.totalPrice?.toLocaleString()}</span>
                    <span className="mp-total-breakdown">
                      Flight ₹{pkg.flight?.price?.toLocaleString()} + Hotel ₹{pkg.hotel?.price?.toLocaleString()}
                      {pkg.places && pkg.places.length > 0 && ` + Tickets ₹${getPlacesTotal(pkg.places).toLocaleString()}`}
                    </span>
                  </div>
                  <button className="mp-book-btn">Book Now</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          REVIEWS SECTION
          ═══════════════════════════════════════════ */}
      <div className="mp-reviews-section">
        <div className="mp-reviews-header">
          <h3 className="mp-reviews-title">Traveler Reviews</h3>
          <p className="mp-reviews-subtitle">Share your experience with AI-planned trips</p>
        </div>

        {/* Review Form */}
        <form onSubmit={handleSubmitReview} className="mp-review-form">
          <div className="mp-review-form-top">
            <div className="mp-review-avatar">
              <FaUser />
            </div>
            <div className="mp-review-form-content">
              <p className="mp-review-form-name">
                {currentUser ? (currentUser.displayName || 'Traveler') : 'Log in to review'}
              </p>
              <StarRating
                rating={reviewRating}
                interactive={true}
                onRate={setReviewRating}
                onHover={setHoverRating}
                hoverVal={hoverRating}
              />
            </div>
          </div>
          <textarea
            className="mp-review-input"
            placeholder={currentUser ? "How was your AI-planned trip? Share your thoughts..." : "Please log in to leave a review"}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            rows={3}
            disabled={!currentUser}
          />
          <button
            type="submit"
            className="mp-review-submit"
            disabled={!currentUser || !reviewText.trim() || reviewRating === 0 || submittingReview}
          >
            {submittingReview ? 'Posting...' : 'Post Review'}
          </button>
        </form>

        {/* Reviews List */}
        {reviews.length > 0 && (
          <div className="mp-reviews-list">
            {reviews.map((review) => (
              <div className="mp-review-card" key={review.id}>
                <div className="mp-review-card-top">
                  <div className="mp-review-user-avatar">
                    {review.userName?.charAt(0)?.toUpperCase() || 'T'}
                  </div>
                  <div className="mp-review-user-info">
                    <span className="mp-review-user-name">{review.userName}</span>
                    <span className="mp-review-date">{formatDate(review.createdAt)}</span>
                  </div>
                  <StarRating rating={review.rating} interactive={false} />
                </div>
                <p className="mp-review-text">{review.text}</p>
              </div>
            ))}
          </div>
        )}

        {reviews.length === 0 && (
          <div className="mp-reviews-empty">
            <p>No reviews yet. Be the first to share your experience! ✈️</p>
          </div>
        )}
      </div>
    </div>
  );
}
