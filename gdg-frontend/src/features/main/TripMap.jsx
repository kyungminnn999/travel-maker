import { useEffect, useMemo, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { buildMapData } from "./model/trip.js";
import { Icon } from "./ui.jsx";

const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
let libraries;
function loadMaps() {
  if (!apiKey)
    return Promise.reject(new Error("Google 지도 키가 설정되지 않았어요."));
  if (!libraries) {
    setOptions({ key: apiKey, v: "weekly", language: "ko" });
    libraries = Promise.all([
      importLibrary("maps"),
      importLibrary("marker"),
      importLibrary("core"),
    ]);
    libraries.catch(() => {
      libraries = null;
    });
  }
  return libraries;
}
const groupColors = ["#A064DD", "#597FA3", "#B27348", "#53896B"];

export default function TripMap({
  activities = [],
  participants = [],
  selectedActivityId,
  type = null,
  participantId,
  onSelectActivity,
  expanded = false,
  onExpandedChange,
  onPickLocation,
}) {
  const container = useRef(null),
    mapRef = useRef(null),
    layerRef = useRef([]),
    markerRef = useRef(new Map()),
    clickRef = useRef(onSelectActivity),
    pickRef = useRef(onPickLocation);
  const [status, setStatus] = useState("loading"),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0),
    [ready, setReady] = useState(0);
  const data = useMemo(
    () => buildMapData(activities, participants, { type, participantId }),
    [activities, participants, type, participantId],
  );
  const dataRef = useRef(data),
    selectedRef = useRef(selectedActivityId);
  useEffect(() => {
    clickRef.current = onSelectActivity;
    pickRef.current = onPickLocation;
    dataRef.current = data;
    selectedRef.current = selectedActivityId;
  }, [onSelectActivity, onPickLocation, data, selectedActivityId]);
  const fit = () => {
    const map = mapRef.current,
      points = dataRef.current.markers;
    if (!map || !points.length) return;
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach((point) => bounds.extend(point.location));
    if (points.length === 1) {
      map.setCenter(points[0].location);
      map.setZoom(15);
    } else {
      map.fitBounds(bounds, 40);
      window.google.maps.event.addListenerOnce(map, "idle", () => {
        if (map.getZoom() > 16) map.setZoom(16);
      });
    }
  };
  useEffect(() => {
    let disposed = false,
      resize,
      timeout;
    const target = container.current,
      markerStore = markerRef.current;
    const authFailure = () => {
      if (!disposed) {
        setStatus("error");
        setError(
          "Google 지도를 인증하지 못했어요. 키와 무료 사용 한도를 확인해 주세요.",
        );
      }
    };
    const previousAuthFailure = window.gm_authFailure;
    window.gm_authFailure = authFailure;
    loadMaps()
      .then(([maps]) => {
        if (disposed) return;
        const first = dataRef.current.markers[0]?.location ?? {
          lat: 20,
          lng: 0,
        };
        const map = new maps.Map(target, {
          center: first,
          zoom: dataRef.current.markers.length ? 14 : 2,
          mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "cooperative",
          keyboardShortcuts: true,
          mapTypeControl: false,
          streetViewControl: false,
        });
        mapRef.current = map;
        const loaded = () => {
          if (!disposed) {
            setStatus("ready");
            clearTimeout(timeout);
          }
        };
        map.addListener("tilesloaded", loaded);
        map.addListener("click", (event) => {
          if (pickRef.current && event.latLng)
            pickRef.current({
              lat: event.latLng.lat(),
              lng: event.latLng.lng(),
            });
        });
        resize = new ResizeObserver(() => {
          window.google.maps.event.trigger(map, "resize");
        });
        resize.observe(target);
        setReady((value) => value + 1);
        timeout = window.setTimeout(() => {
          if (!disposed) {
            setStatus("error");
            setError(
              "지도를 불러오는 데 시간이 걸리고 있어요. 연결을 확인한 뒤 다시 시도해 주세요.",
            );
          }
        }, 20000);
      })
      .catch((problem) => {
        if (!disposed) {
          setStatus("error");
          setError(problem.message || "지도를 불러오지 못했어요.");
        }
      });
    return () => {
      disposed = true;
      clearTimeout(timeout);
      resize?.disconnect();
      layerRef.current.forEach((layer) => {
        if (layer.map !== undefined) layer.map = null;
        else layer.setMap?.(null);
      });
      layerRef.current = [];
      markerStore.clear();
      if (mapRef.current)
        window.google?.maps.event.clearInstanceListeners(mapRef.current);
      mapRef.current = null;
      target.replaceChildren();
      if (window.gm_authFailure === authFailure)
        window.gm_authFailure = previousAuthFailure;
    };
  }, [attempt]);
  useEffect(() => {
    if (!mapRef.current || !ready) return;
    let cancelled = false;
    loadMaps().then(([maps, markers]) => {
      if (cancelled || !mapRef.current) return;
      layerRef.current.forEach((layer) => {
        if (layer.map !== undefined) layer.map = null;
        else layer.setMap?.(null);
      });
      layerRef.current = [];
      markerRef.current.clear();
      const groups = [
        ...new Set(
          data.markers
            .filter((x) => x.type === "separate")
            .map((x) => x.groupId),
        ),
      ];
      data.segments.forEach((segment) => {
        const color =
          segment.type === "separate"
            ? groupColors[
                Math.max(0, groups.indexOf(segment.groupId)) %
                  groupColors.length
              ]
            : groupColors[0];
        const dashed =
          segment.type === "separate" && groups.indexOf(segment.groupId) > 0;
        const line = new maps.Polyline({
          path: segment.points,
          geodesic: true,
          map: mapRef.current,
          strokeColor: color,
          strokeWeight: 3,
          strokeOpacity: dashed ? 0 : 0.8,
          clickable: false,
          icons: dashed
            ? [
                {
                  icon: {
                    path: "M 0,-1 0,1",
                    strokeOpacity: 1,
                    strokeWeight: 3,
                    strokeColor: color,
                  },
                  offset: "0",
                  repeat: "11px",
                },
              ]
            : [],
        });
        layerRef.current.push(line);
      });
      data.markers.forEach((activity) => {
        const element = document.createElement("span");
        element.className =
          "tm-map-marker" +
          (data.meetingIds.includes(activity.id) ? " reunion" : "") +
          (activity.type === "separate" ? " separate" : "") +
          (activity.visited ? " visited" : "");
        element.classList.toggle(
          "selected",
          activity.id === selectedRef.current,
        );
        element.textContent = String(activity.number);
        element.style.setProperty(
          "--marker-color",
          activity.type === "separate"
            ? groupColors[
                Math.max(0, groups.indexOf(activity.groupId)) %
                  groupColors.length
              ]
            : groupColors[0],
        );
        const marker = new markers.AdvancedMarkerElement({
          map: mapRef.current,
          position: activity.location,
          content: element,
          title:
            activity.title +
            (activity.visited ? " · 방문 완료" : "") +
            (data.meetingIds.includes(activity.id)
              ? " · 다시 만나는 장소"
              : ""),
          gmpClickable: true,
        });
        marker.addListener("click", () => clickRef.current?.(activity.id));
        layerRef.current.push(marker);
        markerRef.current.set(activity.id, { marker, element });
      });
      fit();
    });
    return () => {
      cancelled = true;
    };
  }, [data, ready]);
  useEffect(() => {
    markerRef.current.forEach(({ marker, element }, id) => {
      element.classList.toggle("selected", id === selectedActivityId);
      marker.zIndex = id === selectedActivityId ? 1000 : 1;
    });
    const selected = data.markers.find((x) => x.id === selectedActivityId);
    if (selected && mapRef.current) mapRef.current.panTo(selected.location);
  }, [selectedActivityId, data, ready]);
  const selected = data.markers.find((x) => x.id === selectedActivityId);
  return (
    <div className={"tm-map" + (expanded ? " expanded" : "")}>
      <div
        className="tm-map-canvas"
        ref={container}
        aria-label="여행 장소와 분리·합류 지도"
      />
      <span className="tm-map-tag">
        {onPickLocation ? "지도를 눌러 위치 선택" : "오늘의 여행길"}
      </span>
      <div className="tm-map-controls">
        <button
          className="tm-map-control"
          type="button"
          aria-label="지도 확대"
          onClick={() => mapRef.current?.setZoom(mapRef.current.getZoom() + 1)}
        >
          <Icon name="plus" />
        </button>
        <button
          className="tm-map-control"
          type="button"
          aria-label="지도 축소"
          onClick={() => mapRef.current?.setZoom(mapRef.current.getZoom() - 1)}
        >
          <Icon name="minus" />
        </button>
        {onExpandedChange && (
          <button
            className="tm-map-control"
            type="button"
            aria-label={expanded ? "지도 닫기" : "지도 크게 보기"}
            onClick={() => onExpandedChange(!expanded)}
          >
            <Icon name={expanded ? "close" : "expand"} size={21} />
          </button>
        )}
        <button className="tm-map-fit" type="button" onClick={fit}>
          전체
        </button>
      </div>
      {selected && <span className="tm-map-selection">{selected.title}</span>}
      {status === "loading" && (
        <div className="tm-map-status" role="status">
          <span className="tm-spinner" />
          지도를 불러오고 있어요
        </div>
      )}
      {status === "error" && (
        <div className="tm-map-status error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              setError("");
              setAttempt((x) => x + 1);
            }}
          >
            다시 시도
          </button>
        </div>
      )}
      {status === "ready" && !data.markers.length && !onPickLocation && (
        <div className="tm-map-status">
          <p>표시할 장소의 위치 정보가 없어요.</p>
        </div>
      )}
      <span className="tm-map-caption">일정 연결선 · 실제 길찾기 아님</span>
    </div>
  );
}

export function MapLegend({
  activities,
  participants,
  type = null,
  participantId,
}) {
  const data = buildMapData(activities, participants, { type, participantId });
  const groups = [
    ...new Map(
      activities
        .filter((x) => x.type === "separate" && (!type || type === "separate"))
        .map((x) => [x.groupId, x]),
    ).values(),
  ];
  return (
    <div className="tm-map-legend">
      <span>
        <i className="tm-legend-line" />
        함께하는 일정
      </span>
      {groups.map((group, index) => (
        <span key={group.groupId}>
          <i
            className={"tm-legend-line" + (index ? " dashed" : "")}
            style={{ borderColor: groupColors[index % groupColors.length] }}
          />
          {group.participantLabel}
        </span>
      ))}
      {data.meetingIds.length > 0 && (
        <span>
          <i className="tm-legend-meeting" />
          다시 만나는 장소
        </span>
      )}
      {data.missingCount > 0 && (
        <small>
          위치 정보가 없는 일정 {data.missingCount}개는 목록에서 확인해 주세요.
        </small>
      )}
    </div>
  );
}
