/* global H */
import React, { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import { useLocation, useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Footer from "../../components/Footer";
import styles from "../../styles/TransportPages/useRoute.module.css";

function ChangeView({ center, zoom }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, zoom);
    }
  }, [center, zoom, map]);

  return null;
}

const decodeGeoJsonPolyline = (geometry) => {
  try {
    if (!geometry || !geometry.coordinates) return [];
    return geometry.coordinates.map(([lon, lat]) => [lat, lon]);
  } catch (err) {
    console.error("Error decoding geometry:", err);
    return [];
  }
};

const getCookie = (name) => {
  const cookieValue = document.cookie
    .split("; ")
    .find((row) => row.startsWith(name + "="));
  return cookieValue ? cookieValue.split("=")[1] : null;
};

const UseRoute = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state;

  const [currentPosition, setCurrentPosition] = useState(null);
  const [pointsAwarded, setPointsAwarded] = useState(false);
  const [mapKey, setMapKey] = useState(Date.now());

  useEffect(() => {
    if (!state) {
      navigate("/Cars", { replace: true });
    }
  }, [state, navigate]);

  useEffect(() => {
    if (!navigator.geolocation) {
      console.error("Geolocation is not supported by your browser.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setCurrentPosition([
          position.coords.latitude,
          position.coords.longitude,
        ]);
      },
      (error) => {
        console.error("Error watching position:", error);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  const decodedPolyline = useMemo(() => {
    if (!state?.route) return [];
    return decodeGeoJsonPolyline(state.route.geometry);
  }, [state]);

  useEffect(() => {
    if (!currentPosition || !state?.destinationCoords || pointsAwarded) return;

    const [destLat, destLon] = state.destinationCoords;
    const [currLat, currLon] = currentPosition;

    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371 * 1000;

    const dLat = toRad(destLat - currLat);
    const dLon = toRad(destLon - currLon);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(currLat)) *
        Math.cos(toRad(destLat)) *
        Math.sin(dLon / 2) ** 2;

    const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    if (distance <= 200) {
      setPointsAwarded(true);

      let routePoints = Math.ceil((state.routeDistance || 0) / 1000);
      const transportType = state.transport
        ? state.transport.charAt(0).toUpperCase() + state.transport.slice(1).toLowerCase()
        : "";

      if (transportType === "Tram" || transportType === "Bus") {
        routePoints *= 3;
      }

      const totalPoints = routePoints + (state.bonusPoints || 0);

      fetch(`http://localhost:8000/api/update_user_progress/${totalPoints}/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken"),
        },
        credentials: "include",
        body: JSON.stringify({
          current_position: currentPosition,
          destination: state.destinationCoords,
        }),
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.message === "Points added") {
            let alertMessage = `Congrats! You've earned ${totalPoints} points. Total Routes: ${data.total_routes}`;

            if (transportType === "Tram" || transportType === "Bus") {
              alertMessage += "\n(3x points boost applied for public transport!)";
            }

            if ((state.bonusPoints || 0) > 0) {
              alertMessage += `\n(Bonus points for not going through a high pollution zone: ${state.bonusPoints})`;
            }

            alert(alertMessage);

            navigate("/end-route", {
              state: {
                originCoords: state.originCoords,
                destinationCoords: state.destinationCoords,
                mapCenter: state.mapCenter,
                routeDistance: state.routeDistance,
                routeDuration: state.routeDuration,
                routeCost: state.routeCost,
                polyline: decodedPolyline,
                transport: transportType,
                route_short_name: state.route_short_name,
                route_long_name: state.route_long_name,
                agency_id: state.agency_id,
                origin: state.origin,
                destination: state.destination,
              },
            });
          }
        })
        .catch((error) => console.error("Error updating progress:", error));
    }
  }, [currentPosition, state, pointsAwarded, navigate, decodedPolyline]);

  const originIcon = useMemo(
    () =>
      new L.Icon({
        iconUrl:
          "https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers/img/marker-icon-green.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      }),
    []
  );

  const destinationIcon = useMemo(
    () =>
      new L.Icon({
        iconUrl:
          "https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers/img/marker-icon-red.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      }),
    []
  );

  const userIcon = useMemo(
    () =>
      new L.Icon({
        iconUrl: "https://maps.google.com/mapfiles/kml/shapes/arrow.png",
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      }),
    []
  );

  if (!state || !state.route) {
    return null;
  }

  const { originCoords, destinationCoords, mapCenter } = state;
  const centerPosition = currentPosition || mapCenter || originCoords;
  const zoomLevel = currentPosition ? 18 : 12;

  const recenterMap = () => {
    if (!currentPosition) return;
    setMapKey(Date.now());
  };

  return (
    <div>
      {currentPosition && (
        <button className={styles.recenterButton} onClick={recenterMap}>
          Recenter
        </button>
      )}

      <div className={styles.useRouteContainer}>
        <div className={styles.mapWrapper}>
          <MapContainer
            key={mapKey}
            center={centerPosition}
            zoom={zoomLevel}
            scrollWheelZoom={true}
            className={styles.leafletContainer}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="&copy; OpenStreetMap contributors"
            />

            {originCoords && (
              <Marker position={originCoords} icon={originIcon}>
                <Popup>Origin</Popup>
              </Marker>
            )}

            {destinationCoords && (
              <Marker position={destinationCoords} icon={destinationIcon}>
                <Popup>Destination</Popup>
              </Marker>
            )}

            {currentPosition && (
              <Marker position={currentPosition} icon={userIcon}>
                <Popup>You are here</Popup>
              </Marker>
            )}

            {decodedPolyline.length > 0 && (
              <Polyline positions={decodedPolyline} color="blue" weight={4} />
            )}

            <ChangeView center={centerPosition} zoom={zoomLevel} />
          </MapContainer>
        </div>

        <Footer />
      </div>
    </div>
  );
};

export default UseRoute;