const formSection = document.querySelector('#review-form-section');
const form = document.querySelector('#review-form');
const formMessage = document.querySelector('#form-message');
const reviewsContainer = document.querySelector('#reviews');
const reviewsMessage = document.querySelector('#reviews-message');
const reviewCount = document.querySelector('#review-count');
const params = new URLSearchParams(window.location.search);
const listingId = params.get('listingId');

if (listingId) {
  formSection.hidden = false;
  document.querySelector('#listing-id').value = listingId;
  document.querySelector('#review-listing-name').textContent =
    `For: ${params.get('listingName') || 'Selected stay'}`;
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

async function loadReviews() {
  const query = listingId ? `?listingId=${encodeURIComponent(listingId)}` : '';
  reviewsMessage.textContent = 'Loading reviews…';
  reviewsContainer.replaceChildren();

  try {
    const response = await fetch(`/api/reviews${query}`);
    const reviews = await response.json();
    if (!response.ok) throw new Error(reviews.error || 'Could not load reviews.');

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

form.addEventListener('submit', async event => {
  event.preventDefault();
  formMessage.textContent = 'Saving your review…';
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    const response = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        listingId: form.elements.listingId.value,
        rating: Number(form.elements.rating.value),
        comment: form.elements.comment.value
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not save your review.');

    form.reset();
    document.querySelector('#listing-id').value = listingId;
    formMessage.textContent = 'Your review was added.';
    await loadReviews();
  } catch (error) {
    formMessage.textContent = error.message || 'Could not save your review. Please try again.';
  } finally {
    submitButton.disabled = false;
  }
});

loadReviews();
