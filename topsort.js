// =====================================================
// TOPSORT CONFIGURATION
// =====================================================
const TOPSORT_API_URL = 'https://api.topsort.com/v2/auctions';
const TOPSORT_AUTH_TOKEN = 'TSE_5QObGnnvT1L6D4BHRv8TnWBYBnGkdT1VbKAE';

// =====================================================
// ORGANIC "WHAT'S TRENDING" ITEMS
// These are the default editorial picks shown in the carousel.
// =====================================================
const ORGANIC_TRENDING_ITEMS = [
    {
        assetURL: "https://div6procdn.shopdutyfree.com/media/wysiwyg/Branded-Carousel-514x605_Clinique.jpg",
        assetHref: "https://worlddutyfree.com/en/133/brands/clinique",
        description: "Activate Your Glow with Clinique",
        brandName: "Clinique"
    },
    {
        assetURL: "https://div6procdn.shopdutyfree.com/media/wysiwyg/Branded-Carousel-514x605_La-Mer.jpg",
        assetHref: "https://worlddutyfree.com/en/133/brands/la-mer",
        description: "Refresh Your Regime with La Mer",
        brandName: "La Mer"
    },
    {
        assetURL: "https://div6procdn.shopdutyfree.com/media/wysiwyg/Branded-Carousel-514x605_Jo-Malone.jpg",
        assetHref: "https://worlddutyfree.com/en/133/brands/jo-malone-london",
        description: "Find Your Signature Jo Malone London Scent",
        brandName: "Jo Malone London"
    },
    {
        assetURL: "https://div6procdn.shopdutyfree.com/media/wysiwyg/Branded-Carousel-514x605_Creed.jpg",
        assetHref: "https://worlddutyfree.com/en/133/brands/creed",
        description: "Uncover Precision-crafted Creed Fragrances",
        brandName: "Creed"
    }
];

// =====================================================
// HARDCODED TOPSORT AUCTION RESPONSE
// In production this would come from the live API.
// =====================================================
const HARDCODED_AUCTION_RESPONSE = {
    results: [
        {
            winners: [
                {
                    type: "vendor",
                    id: "2001",
                    resolvedBidId: "bid-trend-001",
                    asset: [
                        {
                            url: "https://topsortassets.com/trend1.json",
                            content: {
                                assetURL: "https://images.unsplash.com/photo-1619946794135-5bc917a27793?w=514&h=605&fit=crop",
                                assetHref: "cartier.html",
                                brandName: "Cartier",
                                description: "Timeless elegance on your wrist",
                                ctaLink: "https://worlddutyfree.com/en/133/brands/cartier",
                                ctaText: "Shop Cartier"
                            }
                        }
                    ],
                    rank: 1
                }
            ],
            error: false
        }
    ]
};

// =====================================================
// RENDERING
// =====================================================

/**
 * Renders a single trending item card.
 * @param {Object} item - Item data with assetURL, assetHref, description, brandName
 * @param {boolean} isFeatured - Whether this is a Topsort-promoted item
 * @param {string|null} resolvedBidId - The resolved bid ID for event tracking
 * @returns {string} HTML string
 */
function renderTrendingItem(item, isFeatured = false, resolvedBidId = null) {
    const featuredLabel = isFeatured ? '<span class="featured-label">Recommended</span>' : '';
    const itemRef = resolvedBidId ? `data-item-ref="${resolvedBidId}"` : '';

    return `
        <div class="trending-item" ${itemRef}>
            <a href="${item.assetHref}" ${resolvedBidId ? `onclick="recordEngagement('${resolvedBidId}')"` : ''}>
                ${featuredLabel}
                <img src="${item.assetURL}" alt="${item.description}" class="trending-image">
                <div class="trending-overlay">
                    ${item.brandName ? `<div class="trending-brand">${item.brandName}</div>` : ''}
                    <div class="trending-description">${item.description}</div>
                </div>
            </a>
        </div>
    `;
}

// =====================================================
// EVENT TRACKING (impressions & clicks)
// =====================================================

const reportedImpressions = new Set();
const visibilityTimers = new Map();

function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

function getOpaqueUserId() {
    let userId = localStorage.getItem('opaqueUserId');
    if (!userId) {
        userId = generateUUID();
        localStorage.setItem('opaqueUserId', userId);
    }
    return userId;
}

async function sendEvent(eventType, resolvedBidId) {
    const eventData = {
        [eventType]: [{
            resolvedBidId: resolvedBidId,
            occurredAt: new Date().toISOString(),
            opaqueUserId: getOpaqueUserId(),
            id: generateUUID()
        }]
    };

    console.log(`Sending ${eventType} event:`, eventData);

    try {
        const response = await fetch('https://api.topsort.com/v2/events', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${TOPSORT_AUTH_TOKEN}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(eventData)
        });

        if (!response.ok) {
            console.error(`Failed to send ${eventType} event:`, response.status);
        } else {
            console.log(`${eventType} event sent successfully`);
        }
    } catch (error) {
        console.error(`Error sending ${eventType} event:`, error);
    }
}

function recordEngagement(resolvedBidId) {
    sendEvent('clicks', resolvedBidId);
}

function recordImpression(resolvedBidId) {
    if (reportedImpressions.has(resolvedBidId)) return;
    reportedImpressions.add(resolvedBidId);
    sendEvent('impressions', resolvedBidId);
}

function setupImpressionTracking() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const resolvedBidId = entry.target.dataset.itemRef;
            if (!resolvedBidId) return;

            if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
                if (!visibilityTimers.has(resolvedBidId)) {
                    const timer = setTimeout(() => {
                        recordImpression(resolvedBidId);
                        visibilityTimers.delete(resolvedBidId);
                    }, 1000);
                    visibilityTimers.set(resolvedBidId, timer);
                }
            } else {
                if (visibilityTimers.has(resolvedBidId)) {
                    clearTimeout(visibilityTimers.get(resolvedBidId));
                    visibilityTimers.delete(resolvedBidId);
                }
            }
        });
    }, { root: null, rootMargin: '0px', threshold: 0.5 });

    document.querySelectorAll('.trending-item[data-item-ref]').forEach(item => {
        observer.observe(item);
    });
}

// =====================================================
// TOPSORT AUCTION API CALL (hardcoded response)
// =====================================================

/**
 * Calls the Topsort auction API for the "What's Trending" placement.
 * The response is hardcoded for demo purposes.
 * @returns {Promise<Object>} Auction response with winners
 */
async function callTopsortAuction() {
    const payload = {
        auctions: [
            {
                type: "banners",
                slots: 1,
                slotId: "whats-trending"
            }
        ]
    };

    console.log('Calling Topsort Auction API:', TOPSORT_API_URL);
    console.log('Request payload:', JSON.stringify(payload, null, 2));

    // --- Hardcoded response (replace with real fetch in production) ---
    // In production, this would be:
    //
    // const response = await fetch(TOPSORT_API_URL, {
    //     method: 'POST',
    //     headers: {
    //         'Authorization': `Bearer ${TOPSORT_AUTH_TOKEN}`,
    //         'Content-Type': 'application/json'
    //     },
    //     body: JSON.stringify(payload)
    // });
    // if (!response.ok) throw new Error(`Topsort API error: ${response.status}`);
    // return response.json();

    console.log('Hardcoded auction response:', HARDCODED_AUCTION_RESPONSE);
    return HARDCODED_AUCTION_RESPONSE;
}

// =====================================================
// MAIN LOGIC
// =====================================================

/**
 * Loads the "What's Trending" carousel.
 *
 * 1. Start with the 4 organic trending items.
 * 2. Call the Topsort auction API.
 * 3. If there is a winner, replace the 2nd position with the winner.
 * 4. Render the carousel and set up impression tracking.
 */
async function loadTrendingCarousel() {
    const carouselContainer = document.getElementById('trending-carousel');

    // Start with a copy of the organic items
    const items = ORGANIC_TRENDING_ITEMS.map(item => ({
        item,
        isFeatured: false,
        resolvedBidId: null
    }));

    try {
        // Call Topsort auction API
        const auctionResponse = await callTopsortAuction();

        // Extract the winner (if any)
        const winners = auctionResponse.results?.[0]?.winners || [];
        const winner = winners.find(w => !w.isFallback && w.asset?.[0]?.content);

        if (winner) {
            const content = winner.asset[0].content;
            const href = content.assetHref || content.ctaLink || '#';
            // Append resolvedBidId to the PLP URL so the landing page
            // can attribute product clicks back to this banner
            const separator = href.includes('?') ? '&' : '?';
            const winnerItem = {
                assetURL: content.assetURL,
                assetHref: `${href}${separator}resolvedBidId=${encodeURIComponent(winner.resolvedBidId)}`,
                description: content.description,
                brandName: content.brandName
            };

            console.log(`Topsort winner found: ${winnerItem.brandName} — replacing position 2`);

            // Replace the 2nd position (index 1) with the winner
            items[1] = {
                item: winnerItem,
                isFeatured: true,
                resolvedBidId: winner.resolvedBidId
            };
        } else {
            console.log('No Topsort winner — showing organic items only');
        }
    } catch (error) {
        console.error('Topsort auction failed, showing organic items only:', error);
    }

    // Render the carousel
    carouselContainer.innerHTML = items
        .map(({ item, isFeatured, resolvedBidId }) =>
            renderTrendingItem(item, isFeatured, resolvedBidId)
        )
        .join('');

    // Set up impression tracking for the featured item
    setupImpressionTracking();
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', loadTrendingCarousel);
