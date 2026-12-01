import { useEffect, useState } from "react";
import { ArrowLeft, Heart, MapPin } from "lucide-react";
import {
  Link,
  useParams,
  useLocation,
} from "react-router-dom";

import {
  getDestination,
  type Destination,
} from "../api/destinations";
import { places } from "../data/travelPlaces";
import { destinationPhoto } from "../home/sceneData";


type DestinationDetailsProps = {
  favoriteIds: number[];
  onToggleFavorite: (destinationId: number) => void;
};

export default function DestinationDetails({
  favoriteIds,
  onToggleFavorite,
}: DestinationDetailsProps) {
  const { id } = useParams<{ id: string }>();

  const { state } = useLocation();
  const destinationId = Number(id);
  const publishedPlace = places.find(place => place.id === destinationId);
  const [request, setRequest] = useState<{ id: number; destination?: Destination; error?: string }>();

  useEffect(() => {
    if (!Number.isSafeInteger(destinationId) || destinationId <= 0) return;
    let active = true;
    void getDestination(destinationId).then(
      destination => { if (active) setRequest({ id: destinationId, destination }); },
      error => {
        if (active) setRequest({ id: destinationId, error: error instanceof Error ? error.message : "Could not load destination" });
      },
    );
    return () => { active = false; };
  }, [destinationId]);

  const validId = Number.isSafeInteger(destinationId) && destinationId > 0;
  const response = request?.id === destinationId ? request : undefined;
  const destination = response?.destination ?? publishedPlace;
  const loading = validId && !response && !destination;
  const error = validId ? response?.error : "Invalid destination ID";

  if (loading) {
    return (
      <main className="destination-details">
        <p>Loading destination...</p>
      </main>
    );
  }

  if (!destination) {
    return (
      <main className="not-found-page">
        <h1>Destination not found</h1>

        <p>{error || "This destination does not exist."}</p>

        <Link to="/" className="text-link">
          <ArrowLeft size={16} />
          Back to destinations
        </Link>
      </main>
    );
  }

  const isFavorite = favoriteIds.includes(
    destination.id,
  );

  const categoryName =
    destination.category?.name ?? "Uncategorized";

  const imageSource = destinationPhoto(destination.slug, destination.imageUrl);

  return (
    <main className="destination-details">
      <div className="details-topbar">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          Back to destinations
        </Link>

        <button
          type="button"
          className={`details-save-button ${
            isFavorite ? "is-favorite" : ""
          }`}
          onClick={() =>
            onToggleFavorite(destination.id)
          }
        >
          <Heart
            size={18}
            fill={isFavorite ? "currentColor" : "none"}
          />

          {isFavorite ? "Saved" : "Save place"}
        </button>
      </div>

      <div className="details-hero">
        {imageSource && <img
          key={imageSource}
          src={imageSource}
          alt={destination.name}
          style={state?.cinematicPhoto ? { viewTransitionName: "destination-landscape" } : undefined}
          onError={event => { event.currentTarget.hidden = true; }}
        />}

        <div className="details-hero-overlay">
          <div>
            <p className="eyebrow light">
              {categoryName} · {destination.location}
            </p>

            <h1>{destination.name}</h1>
          </div>
        </div>
      </div>

      <section className="details-content">
        <div>
          <p className="eyebrow">ABOUT THIS PLACE</p>

          <h2>{destination.name}</h2>

          <p className="details-short-description">
            {destination.shortDescription}
          </p>
        </div>

        <div className="details-copy">
          {destination.sections &&
            destination.sections.length > 0 &&
            destination.sections.map((section) => (
              <section
                className="details-section"
                key={section.id}
              >
                <h3>{section.heading}</h3>
                <p>{section.content}</p>
              </section>
            ))}

          <div className="details-location">
            <MapPin size={17} />
            <span>
              {destination.location}, Sri Lanka
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
