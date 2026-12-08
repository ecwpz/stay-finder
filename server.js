require('dotenv').config();

const express = require('express');
const path = require('node:path');
const { MongoClient } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB || 'sample_airbnb';

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '16kb' }));

function getLocationFilter(search) {
  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return {
    $or: [
      { 'address.market': { $regex: escapedSearch, $options: 'i' } },
      { 'address.government_area': { $regex: escapedSearch, $options: 'i' } },
      { 'address.suburb': { $regex: escapedSearch, $options: 'i' } }
    ]
  };
}

app.get('/api/listings', async (req, res) => {
  const search = req.query.q;
  if (typeof search !== 'string' || !search.trim() || search.trim().length > 80) {
    return res.status(400).json({ error: 'Enter a search term up to 80 characters.' });
  }

  let priceRange;
  if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
    const minPrice = req.query.minPrice;
    const maxPrice = req.query.maxPrice;
    if (
      typeof minPrice !== 'string'
      || !/^\d+(\.\d+)?$/.test(minPrice)
      || (maxPrice !== undefined && (typeof maxPrice !== 'string' || !/^\d+(\.\d+)?$/.test(maxPrice)))
    ) {
      return res.status(400).json({ error: 'Enter a valid price range.' });
    }

    const minimum = Number(minPrice);
    const maximum = maxPrice === undefined ? null : Number(maxPrice);
    if (!Number.isFinite(minimum) || minimum < 0 || (maximum !== null && (!Number.isFinite(maximum) || maximum <= minimum))) {
      return res.status(400).json({ error: 'Enter a valid price range.' });
    }
    priceRange = { minimum, maximum };
  }

  try {
    const pipeline = [{ $match: getLocationFilter(search.trim()) }];
    if (priceRange) {
      pipeline.push(
        {
          $addFields: {
            _numericPrice: {
              $convert: {
                input: '$price',
                to: 'double',
                onError: null,
                onNull: null
              }
            }
          }
        },
        {
          $match: {
            _numericPrice: {
              $gte: priceRange.minimum,
              ...(priceRange.maximum === null ? {} : { $lt: priceRange.maximum })
            }
          }
        }
      );
    }

    pipeline.push(
      {
        $project: {
          name: 1,
          price: 1,
          'images.picture_url': 1,
          'review_scores.review_scores_rating': 1,
          'address.market': 1,
          'address.government_area': 1,
          'address.suburb': 1
        }
      }
    );
    if (!priceRange) pipeline.push({ $limit: 30 });

    const listings = await req.app.locals.listings.aggregate(pipeline).toArray();

    res.json(
      listings.map(listing => {
        const price = listing.price == null ? null : Number(listing.price.toString());
        const rating = listing.review_scores?.review_scores_rating;

        return {
          id: listing._id.toString(),
          name: listing.name || 'Unnamed listing',
          image: listing.images?.picture_url || null,
          price: Number.isFinite(price) ? price : null,
          rating: Number.isFinite(rating) ? rating : null,
          neighborhood: listing.address?.government_area || listing.address?.suburb || '',
          city: listing.address?.market || ''
        };
      })
    );
  } catch (error) {
    console.error('Listing search failed:', error.message);
    res.status(500).json({ error: 'Could not load listings. Please try again.' });
  }
});

app.get('/api/average-price', async (req, res) => {
  const search = req.query.q;
  if (typeof search !== 'string' || !search.trim() || search.trim().length > 80) {
    return res.status(400).json({ error: 'Enter a search term up to 80 characters.' });
  }

  try {
    const [dashboard] = await req.app.locals.listings
      .aggregate([
        { $match: getLocationFilter(search.trim()) },
        {
          $project: {
            name: { $ifNull: ['$name', 'Unnamed listing'] },
            price: {
              $convert: {
                input: '$price',
                to: 'double',
                onError: null,
                onNull: null
              }
            }
          }
        },
        { $match: { price: { $ne: null } } },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  averagePrice: { $avg: '$price' },
                  listingCount: { $sum: 1 }
                }
              }
            ],
            priceRanges: [
              { $sort: { price: 1 } },
              {
                $bucket: {
                  groupBy: '$price',
                  boundaries: [0, 50, 100, 150, 200, 300, 500, 1000, 5000],
                  default: '5000+',
                  output: {
                    count: { $sum: 1 },
                    examples: {
                      $push: { name: '$name', price: '$price' }
                    }
                  }
                }
              },
              {
                $project: {
                  _id: 1,
                  count: 1,
                  examples: { $slice: ['$examples', 3] }
                }
              }
            ]
          }
        }
      ])
      .toArray();

    const summary = dashboard?.summary[0];
    const rangeLabels = {
      0: 'Under $50',
      50: '$50–$99',
      100: '$100–$149',
      150: '$150–$199',
      200: '$200–$299',
      300: '$300–$499',
      500: '$500–$999',
      1000: '$1,000–$4,999',
      '5000+': '$5,000+'
    };
    const rangeBounds = {
      0: { minPrice: 0, maxPrice: 50 },
      50: { minPrice: 50, maxPrice: 100 },
      100: { minPrice: 100, maxPrice: 150 },
      150: { minPrice: 150, maxPrice: 200 },
      200: { minPrice: 200, maxPrice: 300 },
      300: { minPrice: 300, maxPrice: 500 },
      500: { minPrice: 500, maxPrice: 1000 },
      1000: { minPrice: 1000, maxPrice: 5000 },
      '5000+': { minPrice: 5000, maxPrice: null }
    };

    res.json({
      location: search.trim(),
      averagePrice: summary?.averagePrice ?? null,
      listingCount: summary?.listingCount ?? 0,
      priceRanges: (dashboard?.priceRanges || []).map(range => ({
        label: rangeLabels[range._id] || '$5,000+',
        ...rangeBounds[range._id],
        count: range.count,
        examples: range.examples.map(example => ({
          name: example.name || 'Unnamed listing',
          price: example.price
        }))
      }))
    });
  } catch (error) {
    console.error('Average-price dashboard failed:', error.message);
    res.status(500).json({ error: 'Could not calculate the average price. Please try again.' });
  }
});

app.get('/api/reviews', async (req, res) => {
  const listingId = req.query.listingId;
  if (
    listingId !== undefined
    && (typeof listingId !== 'string' || !/^\d{1,32}$/.test(listingId))
  ) {
    return res.status(400).json({ error: 'Enter a valid listing.' });
  }

  try {
    const filter = listingId ? { listingId } : {};
    const reviews = await req.app.locals.reviews
      .find(filter, {
        projection: { listingId: 1, listingName: 1, rating: 1, comment: 1, createdAt: 1 }
      })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    res.json(reviews.map(review => ({
      id: review._id.toString(),
      listingId: review.listingId,
      listingName: review.listingName,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString()
    })));
  } catch (error) {
    console.error('Review lookup failed:', error.message);
    res.status(500).json({ error: 'Could not load reviews. Please try again.' });
  }
});

app.post('/api/reviews', async (req, res) => {
  const { listingId, rating, comment } = req.body || {};
  if (
    typeof listingId !== 'string'
    || !/^\d{1,32}$/.test(listingId)
    || !Number.isInteger(rating)
    || rating < 1
    || rating > 5
    || typeof comment !== 'string'
    || !comment.trim()
    || comment.trim().length > 1000
  ) {
    return res.status(400).json({ error: 'Enter a listing, a 1–5 star rating, and a review up to 1,000 characters.' });
  }

  try {
    const listing = await req.app.locals.listings.findOne(
      { _id: listingId },
      { projection: { name: 1 } }
    );
    if (!listing) return res.status(404).json({ error: 'That listing could not be found.' });

    const review = {
      listingId,
      listingName: listing.name || 'Unnamed listing',
      rating,
      comment: comment.trim(),
      createdAt: new Date()
    };
    const result = await req.app.locals.reviews.insertOne(review);
    res.status(201).json({
      id: result.insertedId.toString(),
      listingId: review.listingId,
      listingName: review.listingName,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString()
    });
  } catch (error) {
    console.error('Review submission failed:', error.message);
    res.status(500).json({ error: 'Could not save your review. Please try again.' });
  }
});

async function start() {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set. Add the class database connection to .env.');
  }

  const team = process.env.TEAM?.trim();
  if (!team || !/^[a-zA-Z0-9_-]+$/.test(team)) {
    throw new Error('TEAM is missing or invalid. Set TEAM in .env before using reviews.');
  }

  const client = new MongoClient(mongoUri);
  await client.connect();
  app.locals.listings = client.db(databaseName).collection('listingsAndReviews');
  app.locals.reviews = client
    .db(process.env.APP_DB || 'info430_apps')
    .collection(`${team}_reviews`);

  app.listen(port, () => {
    const domain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
    const url = process.env.CODESPACE_NAME && domain
      ? `https://${process.env.CODESPACE_NAME}-${port}.${domain}`
      : `http://localhost:${port}`;
    console.log(`App running at ${url}`);
  });
}

start().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
