import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { priceBreakdown, formatPrice } from "../../logic/pricing";
import { BIDDERS } from "../../logic/auction";
import { ENDING } from "../../lib/ending";
import "./Marketplace.css";

const GRIM = ENDING === "grim";
const MAX_RECEIPT_PHOTOS = 5; // photos shown per receipt line; the rest become "+3"

// PLACEHOLDER wording: the group can rewrite these.
const BANNER = GRIM
  ? {
      title: "Your data has been collected.",
      text: "It is now for sale. Partners are bidding on it right now.",
    }
  : {
      title: "Thank you for participating.",
      text: "Your movement data has been saved and listed for sale.",
    };

const TABS = [
  { id: "listing", label: "Marketplace" },
  { id: "listings", label: "Listings" },
  { id: "about", label: "About" },
];

function formatSubject(number) {
  return `Subject #${String(number).padStart(4, "0")}`;
}

function formatSeconds(ms) {
  return ms === null ? "n/a" : `${(ms / 1000).toFixed(1)}s`;
}

function listPrice(participant) {
  return priceBreakdown(participant.profile, participant.snapshots).total;
}

// Every image in a listing: the face thumbnail first, then the in-game photos in time order.
function listingImages(participant) {
  const images = [];
  if (participant.portrait)
    images.push({ src: participant.portrait, caption: "Facial image · 00:00" });
  participant.snapshots.forEach((snapshot) => {
    images.push({
      src: snapshot.src,
      caption: `Round ${snapshot.round} · ${snapshot.activity} · ${snapshot.time}`,
    });
  });
  return images;
}

// ===== Auction =====

// Plays back the current visitor's scripted auction, one bid at a time.
// Purchase Data ends it early: sold to whoever is leading (never to the visitor).
function useAuctionPlayback(auction) {
  const { bids } = auction;
  const [revealed, setRevealed] = useState(0); // how many bids have appeared so far
  const [ordered, setOrdered] = useState(false);
  const finished = revealed >= bids.length;

  useEffect(() => {
    if (ordered || finished) return;
    // Wait the gap between the previous bid and the next one in the script.
    const previousAt = revealed === 0 ? 0 : bids[revealed - 1].at;
    const timeoutId = setTimeout(
      () => setRevealed((value) => value + 1),
      bids[revealed].at - previousAt
    );
    return () => clearTimeout(timeoutId);
  }, [bids, revealed, ordered, finished]);

  // If they order before any bids appear, the first bidder "wins" instantly.
  const shown = bids.slice(0, ordered ? Math.max(revealed, 1) : revealed);
  const sold = finished || ordered;

  return {
    shown,
    sold,
    ordered,
    winner: sold ? shown.at(-1) : null,
    order: () => setOrdered(true),
  };
}

// A finished auction, for previous participants' listings.
function completedSale(auction) {
  return {
    shown: auction.bids,
    sold: true,
    ordered: false,
    winner: auction.bids.at(-1),
  };
}

// The price to show on a card: sold price, else the current bid, else the list price.
function displayPrice(participant, sale) {
  if (sale.sold) return sale.winner.amount;
  return sale.shown.at(-1)?.amount ?? listPrice(participant);
}

// ===== Listing pieces =====

// The image area: a large image with arrows, its caption, and a clickable thumbnail strip.
function ListingCarousel({ images, sold }) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return <div className="listing__frame listing__frame--empty">No image</div>;
  }

  const current = images[index];
  // Wraps around at both ends: after the last image comes the first.
  const go = (step) =>
    setIndex((value) => (value + step + images.length) % images.length);

  return (
    <div className="listing__media">
      <figure className="listing__figure">
        <div className="listing__frame">
          <img
            src={current.src}
            alt={current.caption}
            className="listing__image"
          />
          {sold && <span className="listing__sold">Sold</span>}
          {images.length > 1 && (
            <>
              <button
                type="button"
                className="listing__arrow listing__arrow--prev"
                onClick={() => go(-1)}
                aria-label="Previous image"
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                className="listing__arrow listing__arrow--next"
                onClick={() => go(1)}
                aria-label="Next image"
              >
                <ChevronRight />
              </button>
            </>
          )}
        </div>
        <figcaption className="listing__caption">
          {current.caption} · {index + 1}/{images.length}
        </figcaption>
      </figure>

      {images.length > 1 && (
        <ol className="listing__thumbs">
          {images.map((image, imageIndex) => (
            <li key={imageIndex}>
              <button
                type="button"
                className={`listing__thumb ${
                  imageIndex === index ? "listing__thumb--active" : ""
                }`}
                onClick={() => setIndex(imageIndex)}
                aria-label={`Show image ${imageIndex + 1}: ${image.caption}`}
              >
                <img src={image.src} alt="" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// One full listing, laid out like Screen 7 in the Figma.
function Listing({ participant, isOwn, sale, onOrder }) {
  const { profile, snapshots } = participant;
  const topBid = sale.shown.at(-1);

  let bidLine = "Bidding opens shortly";
  if (sale.sold)
    bidLine = `Sold to ${sale.winner.bidder} for ${formatPrice(
      sale.winner.amount
    )}`;
  else if (topBid)
    bidLine = `Current bid: ${formatPrice(topBid.amount)} · ${topBid.bidder}`;

  return (
    <article className="listing">
      {/* key: switching listings remounts the carousel, so it starts at the first image. */}
      <ListingCarousel
        key={participant.id}
        images={listingImages(participant)}
        sold={sale.sold}
      />

      <div className="listing__details">
        <h2 className="listing__title">Personal Data Package</h2>
        <div className="listing__pills">
          {sale.sold ? (
            <span className="pill pill--alert">Sold</span>
          ) : (
            <>
              <span className="pill">Newly Collected</span>
              <span className="pill">Available for purchase</span>
            </>
          )}
        </div>
        <p className="listing__subject">
          {formatSubject(participant.number)}
          {isOwn && " · You"}
        </p>

        <p className="listing__price">{formatPrice(listPrice(participant))}</p>
        <p className="listing__bid" aria-live="polite">
          {bidLine}
        </p>

        <div className="listing__includes">
          <h3 className="listing__includes-title">Package Includes:</h3>
          <ul>
            <li>
              <strong>Facial Image</strong>
              <span>1 portrait, {snapshots.length} candid captures</span>
            </li>
            <li>
              <strong>Body movement data</strong>
              <span>
                {profile.totalAttempts} movements recorded ·{" "}
                {Math.round(profile.compliance * 100)}% compliance
              </span>
            </li>
            <li>
              <strong>Response Patterns</strong>
              <span>
                Avg. response {formatSeconds(profile.avgResponseMs)} ·{" "}
                {profile.missed} missed · longest sequence{" "}
                {profile.longestSequence || "none"}
              </span>
            </li>
          </ul>
        </div>

        <ul className="listing__tags">
          {profile.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>

        {isOwn &&
          (sale.sold ? (
            <p className="listing__sold-note">
              {sale.ordered
                ? `Your order could not be completed. This package was sold to ${sale.winner.bidder}.`
                : "This package is no longer available."}
            </p>
          ) : (
            <button
              type="button"
              className="listing__purchase"
              onClick={onOrder}
            >
              Purchase Data
            </button>
          ))}
      </div>
    </article>
  );
}

// The itemised receipt, with the visitor's own photos as "evidence" for each line.
function PriceReceipt({ participant }) {
  const { lines, total } = priceBreakdown(
    participant.profile,
    participant.snapshots
  );

  return (
    <section className="market-section">
      <h3 className="market-section__title">How this package was priced</h3>
      <ol className="receipt">
        {lines.map((line) => {
          // The base line's evidence is the portrait itself.
          const photos =
            line.id === "base" && participant.portrait
              ? [{ src: participant.portrait }]
              : line.photos;
          const extra = photos.length - MAX_RECEIPT_PHOTOS;

          return (
            <li key={line.id} className="receipt__line">
              <div className="receipt__text">
                <span className="receipt__label">{line.label}</span>
                {line.detail && (
                  <span className="receipt__detail">{line.detail}</span>
                )}
              </div>

              <div className="receipt__photos">
                {photos.slice(0, MAX_RECEIPT_PHOTOS).map((photo, index) => {
                  let frame = "";
                  if (photo.correct === true) frame = "receipt__photo--correct";
                  if (photo.correct === false)
                    frame = "receipt__photo--incorrect";
                  return (
                    <img
                      key={index}
                      src={photo.src}
                      alt=""
                      className={`receipt__photo ${frame}`}
                    />
                  );
                })}
                {extra > 0 && <span className="receipt__more">+{extra}</span>}
              </div>

              <span
                className={`receipt__amount ${
                  line.amount < 0 ? "receipt__amount--negative" : ""
                }`}
              >
                {line.amount > 0 ? "+" : ""}
                {formatPrice(line.amount)}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="receipt__total">
        <span>Total</span>
        <span>{formatPrice(total)}</span>
      </div>
    </section>
  );
}

// The bid feed, newest bid on top.
function BidFeed({ sale }) {
  const newestFirst = [...sale.shown].reverse();

  return (
    <section className="market-section">
      <h3 className="market-section__title">
        {!sale.sold && <span className="live-dot" aria-hidden="true" />}
        {sale.sold ? "Bid history" : "Live bids"}
      </h3>

      {newestFirst.length === 0 ? (
        <p className="bids__empty">Waiting for bids…</p>
      ) : (
        <ol className="bids">
          {newestFirst.map((bid) => {
            const isWinner = sale.sold && bid === sale.winner;
            return (
              <li
                key={bid.id}
                className={`bids__item ${isWinner ? "bids__item--winner" : ""}`}
              >
                <span className="bids__bidder">
                  {bid.bidder}
                  {isWinner && (
                    <span className="bids__winner-tag">Winning bid</span>
                  )}
                </span>
                <span className="bids__amount">{formatPrice(bid.amount)}</span>
                <span className="bids__use">Intended use: {bid.use}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

// ===== Tabs =====

// "Listings": everyone listed this session, the current visitor first.
function ListingsGrid({ participant, others, ownSale, onOpen }) {
  const everyone = [participant, ...others];

  return (
    <section className="market-section">
      <h2 className="market-page-title">All listings</h2>
      <ul className="listings-grid">
        {everyone.map((person) => {
          const isOwn = person.id === participant.id;
          const sale = isOwn ? ownSale : completedSale(person.auction);
          return (
            <li key={person.id}>
              <button
                type="button"
                className="listing-card"
                onClick={() => onOpen(person.id)}
                aria-label={`View ${formatSubject(person.number)}`}
              >
                <img
                  src={person.portrait}
                  alt=""
                  className="listing-card__image"
                />
                <span className="listing-card__body">
                  <span className="listing-card__subject">
                    {formatSubject(person.number)}
                  </span>
                  <span className="listing-card__price">
                    {formatPrice(displayPrice(person, sale))}
                  </span>
                </span>
                <span
                  className={`pill listing-card__status ${
                    sale.sold ? "pill--alert" : ""
                  }`}
                >
                  {isOwn ? "You" : "Sold"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// "About": DataMarket's corporate page. PLACEHOLDER copy: the group can rewrite it.
function AboutPage() {
  return (
    <section className="market-section about">
      <h2 className="market-page-title">About DataMarket</h2>
      <p>
        DataMarket connects verified partners with high-quality human data,
        collected through interactive experiences like the one you just
        completed.
      </p>

      <h3 className="market-section__title">How we value human data</h3>
      <p>
        Every package is priced from the subject&apos;s own behaviour: accuracy,
        response speed, attention, and trainability. The more closely a subject
        follows instructions, the more their data is worth.
      </p>

      <h3 className="market-section__title">Our partners</h3>
      <ul className="about__partners">
        {BIDDERS.map((bidder) => (
          <li key={bidder.name}>
            <strong>{bidder.name}</strong>
            <span>{bidder.use}</span>
          </li>
        ))}
      </ul>

      <p className="about__footnote">All data is collected with consent.</p>
    </section>
  );
}

// ===== Screen 7: the data marketplace =====

function Marketplace({ participant, others, onFinish }) {
  const [view, setView] = useState("listing"); // 'listing' | 'listings' | 'about'
  const [viewingId, setViewingId] = useState(participant.id);
  // The visitor's own auction lives here, so it keeps running while they browse.
  const ownSale = useAuctionPlayback(participant.auction);

  const viewing = others.find((other) => other.id === viewingId) ?? participant;
  const isOwn = viewing.id === participant.id;
  const sale = isOwn ? ownSale : completedSale(viewing.auction);

  function openTab(tab) {
    setView(tab);
    if (tab === "listing") setViewingId(participant.id); // "Marketplace" always opens their own listing
  }

  function openListing(id) {
    setViewingId(id);
    setView("listing");
  }

  return (
    <section className={`market ${GRIM ? "market--grim" : ""}`}>
      <div className="market__inner">
        <header className="market__nav">
          <p className="market__brand">DataMarket</p>
          <nav className="market__tabs" aria-label="DataMarket">
            {TABS.map((tab) => {
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`market__tab ${
                    active ? "market__tab--active" : ""
                  }`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => openTab(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
            <button type="button" className="market__exit" onClick={onFinish}>
              Exit
            </button>
          </nav>
        </header>

        {view === "listing" && (
          <>
            {isOwn ? (
              <div className="market__banner" role="status">
                {GRIM && <span className="live-dot" aria-hidden="true" />}
                <div>
                  <p className="market__banner-title">{BANNER.title}</p>
                  <p className="market__banner-text">{BANNER.text}</p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="market__back"
                onClick={() => openListing(participant.id)}
              >
                ← Back to your listing
              </button>
            )}

            <Listing
              participant={viewing}
              isOwn={isOwn}
              sale={sale}
              onOrder={ownSale.order}
            />
            <PriceReceipt participant={viewing} />
            <BidFeed sale={sale} />
          </>
        )}

        {view === "listings" && (
          <ListingsGrid
            participant={participant}
            others={others}
            ownSale={ownSale}
            onOpen={openListing}
          />
        )}

        {view === "about" && <AboutPage />}
      </div>
    </section>
  );
}

export default Marketplace;
