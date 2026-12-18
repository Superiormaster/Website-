import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Smartphone,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";


function getPlatformName(platform) {
  const names = {
    "superior-news": "Superior News",
    tribe: "Tribe",
  };

  return names[platform] || platform;
}


function getRatioValue(target) {
  if (
    target?.width &&
    target?.height &&
    Number(target.height) > 0
  ) {
    return Number(target.width) / Number(target.height);
  }

  if (target?.ratio) {
    const [width, height] = String(target.ratio)
      .split(":")
      .map(Number);

    if (
      Number.isFinite(width) &&
      Number.isFinite(height) &&
      height > 0
    ) {
      return width / height;
    }
  }

  return 1;
}


function getMediaRatio(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve(1);
      return;
    }

    if (file.type.startsWith("image/")) {
      const image = new Image();

      image.onload = () => {
        if (image.width && image.height) {
          resolve(image.width / image.height);
        } else {
          resolve(1);
        }

        URL.revokeObjectURL(image.src);
      };

      image.onerror = () => {
        resolve(1);
        URL.revokeObjectURL(image.src);
      };

      image.src = URL.createObjectURL(file);

      return;
    }

    if (file.type.startsWith("video/")) {
      const video = document.createElement("video");

      video.preload = "metadata";

      video.onloadedmetadata = () => {
        if (video.videoWidth && video.videoHeight) {
          resolve(
            video.videoWidth / video.videoHeight
          );
        } else {
          resolve(1);
        }

        URL.revokeObjectURL(video.src);
      };

      video.onerror = () => {
        resolve(1);

        if (video.src) {
          URL.revokeObjectURL(video.src);
        }
      };

      video.src = URL.createObjectURL(file);

      return;
    }

    resolve(1);
  });
}


function getFitMode(sourceRatio, targetRatio) {
  if (!sourceRatio || !targetRatio) {
    return "cover";
  }

  const difference =
    Math.abs(sourceRatio - targetRatio) /
    targetRatio;

  return difference <= 0.22
    ? "cover"
    : "contain";
}


function formatFileSize(bytes) {
  if (!bytes) {
    return "0 B";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
  ];

  const index = Math.min(
    Math.floor(
      Math.log(bytes) / Math.log(1024)
    ),
    units.length - 1
  );

  return `${(
    bytes /
    Math.pow(1024, index)
  ).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}


export default function CreativePlacementPreview({
  file,
  targets = [],
  onRemovePlacement,
  onClearFile,
  onUpload,
  uploading = false,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sourceRatio, setSourceRatio] = useState(1);
  const [loadingDimensions, setLoadingDimensions] =
    useState(true);

  const mobileScrollerRef = useRef(null);

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const objectUrl = useMemo(() => {
    if (!file) {
      return null;
    }

    return URL.createObjectURL(file);
  }, [file]);


  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);


  useEffect(() => {
    let cancelled = false;

    async function loadDimensions() {
      if (!file) {
        setSourceRatio(1);
        setLoadingDimensions(false);
        return;
      }

      setLoadingDimensions(true);

      const ratio = await getMediaRatio(file);

      if (!cancelled) {
        setSourceRatio(ratio);
        setLoadingDimensions(false);
      }
    }

    loadDimensions();

    return () => {
      cancelled = true;
    };
  }, [file]);


  const validTargets = useMemo(() => {
    return targets
      .filter(
        (target) =>
          target &&
          target.platform &&
          target.placement
      )
      .map((target) => {
        const spec = target.spec || {};

        return {
          ...target,

          name:
            target.name ||
            spec.name ||
            target.placement,

          description:
            target.description ||
            spec.description ||
            "",

          width:
            target.width ||
            spec.width ||
            null,

          height:
            target.height ||
            spec.height ||
            null,

          ratio:
            target.ratio ||
            spec.ratio ||
            null,

          recommended:
            target.recommended ??
            spec.recommended ??
            false,

          formats:
            target.formats ||
            spec.formats ||
            [],
        };
      });
  }, [targets]);


  useEffect(() => {
    if (!validTargets.length) {
      setActiveIndex(0);
      return;
    }

    setActiveIndex((current) =>
      Math.min(
        current,
        validTargets.length - 1
      )
    );
  }, [validTargets.length]);


  const activeTarget =
    validTargets[activeIndex] || null;

  const activeTargetRatio =
    getRatioValue(activeTarget);

  const fitMode = getFitMode(
    sourceRatio,
    activeTargetRatio
  );

  const canUpload =
    Boolean(file) &&
    validTargets.length > 0 &&
    !uploading;


  const goTo = (index) => {
    if (!validTargets.length) {
      return;
    }

    const nextIndex = Math.max(
      0,
      Math.min(
        index,
        validTargets.length - 1
      )
    );

    setActiveIndex(nextIndex);

    const scroller =
      mobileScrollerRef.current;

    if (scroller) {
      scroller.scrollTo({
        left:
          scroller.clientWidth *
          nextIndex,
        behavior: "smooth",
      });
    }
  };


  const goPrevious = () => {
    goTo(activeIndex - 1);
  };


  const goNext = () => {
    goTo(activeIndex + 1);
  };


  const handleTouchStart = (event) => {
    const touch = event.touches?.[0];

    if (!touch) {
      return;
    }

    touchStartX.current =
      touch.clientX;

    touchStartY.current =
      touch.clientY;
  };


  const handleTouchEnd = (event) => {
    if (
      touchStartX.current === null ||
      touchStartY.current === null
    ) {
      return;
    }

    const touch =
      event.changedTouches?.[0];

    if (!touch) {
      return;
    }

    const deltaX =
      touch.clientX -
      touchStartX.current;

    const deltaY =
      touch.clientY -
      touchStartY.current;

    touchStartX.current = null;
    touchStartY.current = null;

    if (
      Math.abs(deltaY) >
      Math.abs(deltaX)
    ) {
      return;
    }

    if (Math.abs(deltaX) < 50) {
      return;
    }

    if (deltaX < 0) {
      goNext();
    } else {
      goPrevious();
    }
  };


  const handleMobileScroll = () => {
    const scroller =
      mobileScrollerRef.current;

    if (!scroller) {
      return;
    }

    const width =
      scroller.clientWidth;

    if (!width) {
      return;
    }

    const index = Math.round(
      scroller.scrollLeft / width
    );

    if (
      index !== activeIndex &&
      index >= 0 &&
      index < validTargets.length
    ) {
      setActiveIndex(index);
    }
  };


  if (!file) {
    return null;
  }


  if (!validTargets.length) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex items-start gap-3">

          <div className="flex-1">

            <h3 className="font-bold text-amber-900">
              No advertising placements selected
            </h3>

            <p className="mt-1 text-sm text-amber-800">
              Go back to Placement and select
              at least one placement before
              uploading your creative.
            </p>

          </div>

          <button
            type="button"
            onClick={onClearFile}
            className="rounded-lg p-2 text-amber-700 hover:bg-amber-100"
            aria-label="Remove selected file"
          >
            <X className="h-5 w-5" />
          </button>

        </div>
      </section>
    );
  }


  return (
    <section className="w-full overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">

      {/* HEADER */}

      <div className="border-b border-gray-200 px-5 py-5 dark:border-gray-800 sm:px-6">

        <div className="flex items-start justify-between gap-4">

          <div className="min-w-0">

            <div className="flex items-center gap-2">

              <Monitor className="h-5 w-5 text-indigo-600" />

              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Placement Preview
              </h2>

            </div>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              See how your creative fits each selected
              advertising placement before uploading.
            </p>

          </div>

          <button
            type="button"
            onClick={onClearFile}
            disabled={uploading}
            className="shrink-0 rounded-xl border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 hover:text-red-600 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-900"
          >
            <X className="h-5 w-5" />
          </button>

        </div>


        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">

          <span className="rounded-full bg-gray-100 px-3 py-1.5 font-medium text-gray-700 dark:bg-gray-900 dark:text-gray-300">
            {file.type.startsWith("video/")
              ? "Video"
              : "Image"}
          </span>

          <span className="max-w-[240px] truncate text-gray-500 dark:text-gray-400">
            {file.name}
          </span>

          <span className="text-gray-400">
            {formatFileSize(file.size)}
          </span>

        </div>

      </div>


      {/* DESKTOP */}

      <div className="hidden w-full lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">

        {/* NAVIGATOR */}

        <aside className="border-r border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/40">

          <div className="mb-3 px-2">

            <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Selected placements
            </p>

          </div>

          <div className="space-y-2">

            {validTargets.map(
              (target, index) => {

                const selected =
                  index === activeIndex;

                const ratio =
                  getRatioValue(target);

                return (
                  <button
                    key={`${target.platform}-${target.placement}`}
                    type="button"
                    onClick={() =>
                      goTo(index)
                    }
                    className={`group w-full rounded-2xl border p-3 text-left transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-50 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/40"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-gray-700"
                    }`}
                  >

                    <div className="flex items-center gap-3">

                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-900"
                        style={{
                          aspectRatio: ratio,
                        }}
                      >

                        {file.type.startsWith(
                          "video/"
                        ) ? (
                          <video
                            src={objectUrl}
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={objectUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        )}

                      </div>


                      <div className="min-w-0 flex-1">

                        <p
                          className={`truncate text-sm font-bold ${
                            selected
                              ? "text-indigo-700 dark:text-indigo-300"
                              : "text-gray-900 dark:text-white"
                          }`}
                        >
                          {target.name}
                        </p>

                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {getPlatformName(
                            target.platform
                          )}
                        </p>

                        <p className="mt-1 text-[11px] font-medium text-gray-400">
                          {target.width} × {target.height}
                          {target.ratio
                            ? ` · ${target.ratio}`
                            : ""}
                        </p>

                      </div>

                    </div>

                  </button>
                );
              }
            )}

          </div>

        </aside>


        {/* DESKTOP PREVIEW */}

        <div className="min-w-0">

          <div className="flex min-h-[620px] w-full items-center justify-center bg-gray-100 p-8 dark:bg-black/30">

            {loadingDimensions ? (

              <div className="flex h-64 w-64 items-center justify-center rounded-2xl border border-gray-300 bg-white text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900">
                Preparing preview...
              </div>

            ) : (

              <div className="flex w-full items-center justify-center">

                <div
                  className="relative overflow-hidden rounded-2xl bg-gray-200 shadow-2xl dark:bg-gray-900"
                  style={{
                    width: "min(760px, 90%)",
                    aspectRatio:
                      activeTargetRatio,
                    maxHeight: "560px",
                  }}
                >

                  {file.type.startsWith(
                    "video/"
                  ) ? (

                    <video
                      key={objectUrl}
                      src={objectUrl}
                      controls
                      muted
                      playsInline
                      className="h-full w-full"
                      style={{
                        objectFit: fitMode,
                      }}
                    />

                  ) : (

                    <img
                      src={objectUrl}
                      alt="Advertising creative preview"
                      className="h-full w-full"
                      style={{
                        objectFit: fitMode,
                      }}
                    />

                  )}

                </div>

              </div>

            )}

          </div>


          {/* DESKTOP INFO */}

          <div className="border-t border-gray-200 p-5 dark:border-gray-800">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div className="min-w-0">

                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {getPlatformName(
                    activeTarget.platform
                  )}
                </p>

                <h3 className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                  {activeTarget.name}
                </h3>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {activeTarget.description}
                </p>

              </div>


              <div className="flex shrink-0 items-center gap-3">

                <div className="rounded-xl bg-gray-100 px-4 py-2 text-right dark:bg-gray-900">

                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Placement size
                  </p>

                  <p className="mt-0.5 text-sm font-bold text-gray-900 dark:text-white">
                    {activeTarget.width} × {activeTarget.height}
                  </p>

                  {activeTarget.ratio && (
                    <p className="text-xs text-gray-500">
                      {activeTarget.ratio}
                    </p>
                  )}

                </div>


                <button
                  type="button"
                  onClick={() =>
                    onRemovePlacement?.(
                      activeTarget
                    )
                  }
                  disabled={
                    uploading ||
                    validTargets.length <= 1
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>

              </div>

            </div>

          </div>

        </div>

      </div>


      {/* MOBILE */}

      <div className="block w-full lg:hidden">

        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">

          <div className="flex items-center gap-2">

            <Smartphone className="h-4 w-4 text-indigo-600" />

            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {activeIndex + 1} of {validTargets.length}
            </span>

          </div>

          <span className="text-xs text-gray-400">
            Swipe to preview
          </span>

        </div>


        <div
          ref={mobileScrollerRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onScroll={handleMobileScroll}
          className="flex w-full overflow-x-auto snap-x snap-mandatory overscroll-x-contain scrollbar-none"
          style={{
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
          }}
        >

          {validTargets.map(
            (target) => {

              const ratio =
                getRatioValue(target);

              const targetFitMode =
                getFitMode(
                  sourceRatio,
                  ratio
                );

              return (
                <div
                  key={`${target.platform}-${target.placement}`}
                  className="w-full min-w-full shrink-0 snap-center"
                >

                  <div className="flex min-h-[500px] w-full items-center justify-center bg-gray-100 px-4 py-8 dark:bg-black/30">

                    <div
                      className="relative overflow-hidden rounded-2xl bg-gray-200 shadow-xl dark:bg-gray-900"
                      style={{
                        width: "min(430px, 100%)",
                        aspectRatio: ratio,
                        maxHeight: "500px",
                      }}
                    >

                      {file.type.startsWith(
                        "video/"
                      ) ? (

                        <video
                          src={objectUrl}
                          controls
                          muted
                          playsInline
                          className="h-full w-full"
                          style={{
                            objectFit:
                              targetFitMode,
                          }}
                        />

                      ) : (

                        <img
                          src={objectUrl}
                          alt="Advertising creative preview"
                          className="h-full w-full"
                          style={{
                            objectFit:
                              targetFitMode,
                          }}
                        />

                      )}

                    </div>

                  </div>


                  <div className="border-t border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950">

                    <div className="flex items-start justify-between gap-4">

                      <div className="min-w-0">

                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                          {getPlatformName(
                            target.platform
                          )}
                        </p>

                        <h3 className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                          {target.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          {target.description}
                        </p>

                      </div>


                      <div className="shrink-0 rounded-xl bg-gray-100 px-3 py-2 text-right dark:bg-gray-900">

                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Size
                        </p>

                        <p className="text-xs font-bold text-gray-900 dark:text-white">
                          {target.width} × {target.height}
                        </p>

                        <p className="text-[11px] text-gray-500">
                          {target.ratio}
                        </p>

                      </div>

                    </div>


                    <button
                      type="button"
                      onClick={() =>
                        onRemovePlacement?.(
                          target
                        )
                      }
                      disabled={
                        uploading ||
                        validTargets.length <= 1
                      }
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/50 dark:hover:bg-red-950/30"
                    >

                      <Trash2 className="h-4 w-4" />

                      Remove this placement

                    </button>

                  </div>

                </div>
              );
            }
          )}

        </div>


        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-3 py-3 dark:border-gray-800 dark:bg-gray-950 sm:px-4">

          {/* Previous */}
          <button
            type="button"
            onClick={goPrevious}
            disabled={activeIndex === 0}
            aria-label="Previous placement"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 p-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900 sm:px-4 sm:py-2.5"
          >
            <ChevronLeft className="h-4 w-4" />
        
            <span className="hidden sm:inline">
              Previous
            </span>
          </button>
        
        
          {/* Indicators */}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-3">
        
            {validTargets.map(
              (_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => goTo(index)}
                  className={`h-2 rounded-full transition-all ${
                    index === activeIndex
                      ? "w-6 bg-indigo-600"
                      : "w-2 bg-gray-300 dark:bg-gray-700"
                  }`}
                  aria-label={`Preview placement ${index + 1}`}
                />
              )
            )}
        
          </div>
        
        
          {/* Next */}
          <button
            type="button"
            onClick={goNext}
            disabled={
              activeIndex === validTargets.length - 1
            }
            aria-label="Next placement"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 p-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900 sm:px-4 sm:py-2.5"
          >
            <span className="hidden sm:inline">
              Next
            </span>
        
            <ChevronRight className="h-4 w-4" />
          </button>
        
        </div>

      </div>


      {/* UPLOAD */}

      <div className="border-t border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-900/40 sm:p-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p className="text-sm font-bold text-gray-900 dark:text-white">
              Ready to upload?
            </p>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Your creative will be uploaded and then
              processed and reviewed by Superior Ads.
            </p>

          </div>


          <button
            type="button"
            onClick={onUpload}
            disabled={!canUpload}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >

            <Upload className="h-4 w-4" />

            {uploading
              ? "Uploading..."
              : "Upload creative"}

          </button>

        </div>

      </div>

    </section>
  );
}