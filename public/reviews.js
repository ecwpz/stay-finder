const formSection = document.querySelector('#review-form-section');
const form = document.querySelector('#review-form');
const formMessage = document.querySelector('#form-message');
const reviewsContainer = document.querySelector('#reviews');
const reviewsMessage = document.querySelector('#reviews-message');
const reviewCount = document.querySelector('#review-count');
const params = new URLSearchParams(window.location.search);
const listingId = params.get('listingId');
const listingName = params.get('listingName') || 'Selected stay';
const storageKey = 'ship-it-by-noon.reviews';

if (listingId) {
  formSection.hidden = false;
  document.querySelector('#listing-id').value = listingId;
  document.querySelector('#review-listing-name').textContent = `For: ${listingName}`;
}

function isReview(value) {
  return value
    && typeof value.id === 'string'
    && typeof value.listingId === 'string'
    && typeof value.listingName === 'string'
    && Number.isInteger(value.rating)
    && value.rating >= 1
    && value.rating <= 5
    && typeof value.comment === 'string'
    && value.comment.trim().length > 0
    && typeof value.createdAt === 'string'
    && Number.isFinite(Date.parse(value.createdAt));
}

function readReviews() {
  const stored = localStorage.getItem(storageKey);
  if (stored === null) return [];

  const reviews = JSON.parse(stored);
  if (!Array.isArray(reviews) || reviews.some(review => !isReview(review))) {
    throw new Error('Saved reviews are not in a readable format.');
  }
  return reviews;
}

function createReviewCard(review) {
  const card = document.createElement('article');
  card.className = 'review-card';

  const name = document.createElement('h3');
  name.textContent = review.listingName;

  const meta = document.createElement('p');
  meta.className = 'review-meta';
  const date = new Date(review.createdAt);
  meta.textContent = `${review.rating} / 5 stars · ${date.toLocaleDateString()}`;

  const comment = document.createElement('p');
  comment.className = 'review-comment';
  comment.textContent = review.comment;

  card.append(name, meta, comment);
  return card;
}

function loadReviews() {
  reviewsMessage.textContent = 'Loading reviews…';
  reviewsContainer.replaceChildren();

  try {
    const allReviews = readReviews();
    const reviews = listingId
      ? allReviews.filter(review => review.listingId === listingId)
      : allReviews;

    reviewCount.textContent = `${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`;
    if (reviews.length === 0) {
      reviewsMessage.textContent = listingId
        ? 'No reviews for this stay yet. Be the first to add one.'
        : 'No reviews yet. Choose “Add review” on a listing to share the first one.';
      return;
    }

    reviewsMessage.textContent = '';
    reviewsContainer.replaceChildren(...reviews.map(createReviewCard));
  } catch (error) {
    reviewsMessage.textContent = error.message || 'Could not load reviews. Please try again.';
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const reviewListingId = form.elements.listingId.value;
    const rating = Number(form.elements.rating.value);
    const comment = form.elements.comment.value.trim();
    if (!/^\d{1,32}$/.test(reviewListingId) || !Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) {
      throw new Error('Choose a valid rating and enter a review.');
    }

    const review = {
      id: crypto.randomUUID(),
      listingId: reviewListingId,
      listingName,
      rating,
      comment,
      createdAt: new Date().toISOString()
    };
    localStorage.setItem(storageKey, JSON.stringify([review, ...readReviews()]));

    form.reset();
    document.querySelector('#listing-id').value = listingId;
    formMessage.textContent = 'Your review was added.';
    loadReviews();
  } catch (error) {
    formMessage.textContent = `Could not save your review: ${error.message}`;
  }
});

loadReviews();
