// Public API of bklit-tanstack-charts, in bklit-ui's shape. Exports tagged `@internal` at their declaration are kept for
// bklit-ui compatibility only: they are building blocks of the charts, not part of the documented surface.

// ---------------------------------------------------------------------------
// Cartesian charts
// ---------------------------------------------------------------------------

// Line
export { LineChart } from "./line-chart";
export { LineChartLoading } from "./line-chart-loading";
// Area
export { AreaChart } from "./area-chart";
export { AreaChartLoading } from "./area-chart-loading";
// Scatter
export { ScatterChart } from "./scatter-chart";
// Bar
export { BarChart } from "./bar-chart";
export { BarChartLoading } from "./bar-chart-loading";
export { BarYAxis } from "./bar/carriers";
export { useBarDepthEntries } from "./bar/depth-entries";
export { computeSquareColumn, topSquareCenterY } from "./core/bar/geometry";
// Candlestick
export { CandlestickChart } from "./candlestick-chart";
// Composed
export { ComposedChart } from "./composed-chart";
// Live line
export { LiveLineChart } from "./live-line-chart";
export { detectMomentum } from "./core/live-line/momentum";

// Cartesian layers, composed as children of the cartesian charts above.
export { Line, Area, PatternArea, Background, Scatter, Bar, BarSquares, BarColumnTrack, BarDepthProvider, BarDepthBack, BarDepthFront, BarPulse, SeriesBar, BarXAxis, Grid, XAxis, ChartTooltip, Candlestick, YAxis, LiveLine, LiveXAxis, LiveYAxis, ProjectionLine, ProjectionLineEndMarker, LineSeriesTerminalMarker, ChartMarkers, ProfitLossLine } from "./children";
export { SeriesMarkers, MarkerGroup } from "./children";
// Series styling and analytics: the line's backdrop, glow, colour ramp and highlight, trend lines and bands
export { LineBackdrop, TrendLine } from "./kit/cartesian/series-layer-carriers";
export { computeLinearRegression, computeTrendSegment, interpolateTrendSegment } from "./core/analytics/trend";
export { withBollingerBands } from "./core/analytics/bollinger";
export { useAnimatedYDomains } from "./kit/cartesian/use-animated-y-domains";
export { SeriesPointMarker } from "./series-point-marker";
export { ReferenceArea } from "./reference-area";
export { SegmentBackground, SegmentLineFrom, SegmentLineTo } from "./segment";
export { useActiveMarkers } from "./kit/tooltip/use-active-markers";
export { ProfitLossLegend } from "./profit-loss-legend";
export { ProfitLossLegendHoverProvider, useProfitLossLegendHover } from "./kit/legend/legend";
// Curves for the `curve` prop of Line, Area, PatternArea and ProfitLossLine (d3-shape's factories), so a chart needs no d3 import.
export { curveBasis, curveBumpX, curveCardinal, curveCatmullRom, curveLinear, curveMonotoneX, curveNatural, curveStep, curveStepAfter, curveStepBefore } from "d3-shape";

// Range overlays: Band, Deadline, Weekends and the finance-style ChartCrosshair, composed as children of the time-series charts above.
export { Band, ChartCrosshair, CHART_CLIP_PASSTHROUGH, Deadline, extractBandConfigs, extractProjectionLineConfigs, Weekends } from "./range-overlays";
export { computeWeekendIndexRuns, computeWeekendRanges, DEFAULT_WEEKEND_DAYS, isWeekendDate } from "./core/cartesian/date-ranges";
export { BackgroundPatternLayer, TooltipHeader, useChartInteraction } from "./overlay-views";
export { ChartBrush, BrushLayout as ChartBrushLayout } from "./kit/brush";
export { ChartBrushSelectionOverlay, ChartBrushTrackOverlay } from "./kit/brush";

// Linked charts (syncId, syncY, activeIndex) and zoom
export { ChartZoom, TooltipDetail } from "./kit/link";

// ---------------------------------------------------------------------------
// Polar and other chart families
// ---------------------------------------------------------------------------

// Pie
export { PieChart, DEFAULT_HOVER_OFFSET } from "./pie-chart";
export { PieSlice, defaultPieColors, usePieStable, PieProvider, usePie, usePieHover } from "./pie/model";
export { PieCenter, PieCenterShell } from "./pie/center";
// Ring
export { RingChart, Ring, RingGrid, RingLabels } from "./ring-chart";
export { defaultRingColors, useRingStable, useRing, useRingHover, RingProvider } from "./ring/model";
export { RingCenter } from "./ring/center";
// Radar
export { RadarChart, RadarGrid, RadarAxis, RadarLabels, RadarArea, DEFAULT_RADAR_COLORS as defaultRadarColors } from "./radar-chart";
export { RadarProvider, radarCssVars, useRadar, useRadarHover, useRadarStable } from "./radar/context";
// Radial (24h clocks, categories and time series around a circle or a partial arc, angular ring bars): its barrel.
export * from "./radial";
// Gauge
export { Gauge } from "./gauge";
// Funnel
export { FunnelChart } from "./funnel-chart";
// TanStack Charts catalog families on the mark chart (core/mark-chart): treemap, waffle, marimekko, stream, diverging bars, tree, network
export * from "./treemap";
export * from "./waffle";
export * from "./marimekko";
export * from "./stream";
export * from "./diverging";
export * from "./tree";
export * from "./network";
// Heatmap
export { HeatmapChart, HeatmapChartLoading, HeatmapCells, HeatmapXAxis, HeatmapYAxis, HeatmapTooltip, HeatmapLegend, HeatmapSeparator, HeatmapInteractionProvider, HeatmapInteractionBoundary, useHeatmap, HEATMAP_LEGEND_LEVELS, HEATMAP_DEFAULT_LEVEL_COLORS, HEATMAP_DEFAULT_LEVEL_STYLES, HEATMAP_DAY_LABELS } from "./heatmap-chart";
export { HEATMAP_MONTHS_ONE_YEAR, HEATMAP_MONTHS_SIX, HEATMAP_WEEKS_ONE_YEAR, getHeatmapCalendarRangeStart, getHeatmapWeekCount, getHeatmapWeekStartAlignedToRange, getHeatmapWeekStartSunday, getHeatmapYearStartMonth, resolveHeatmapWeekRange } from "./core/heatmap/calendar";
export { filterHeatmapColumns, getHeatmapColumnMonthAnchor, getHeatmapTimeExtent, inferHeatmapCalendarRangeStart } from "./core/heatmap/columns";
export { formatHeatmapYAxisLabel, getHeatmapDayLabels, shouldShowHeatmapYAxisTick } from "./core/heatmap/day-labels";
export { formatHeatmapContributionLabel, formatHeatmapTooltipDate, formatHeatmapTooltipWeekday } from "./core/heatmap/format";
export { getHeatmapContributionLevel } from "./core/heatmap/contribution-level";
export { buildHeatmapRowOpacity } from "./core/heatmap/hover-style";
export { buildHeatmapLegendGradient } from "./core/heatmap/legend-gradient";
export { getHeatmapSeparatorColumnIndices } from "./core/heatmap/separators";
export { buildHeatmapColorScale, buildHeatmapColorScaleFromStyles, buildHeatmapFillScale, defaultHeatmapColorScale, defaultHeatmapFillScale, heatmapLevelPatternId, isHeatmapLevelPattern, levelStylesFromColors, resolveHeatmapLevelStyles } from "./core/heatmap/colors";
export { HeatmapProvider } from "./heatmap/context";
export { heatmapCssVars, levelColorsFromStyles } from "./core/heatmap/css-vars";
// Sunburst
export { SunburstChart, SunburstSegment, SunburstCenter, SunburstLabels, SunburstHint, SunburstBreadcrumb } from "./sunburst-chart";
export { sumValues, buildArcs, ringOptions, clockwiseFraction, defaultSunburstGrowPadding, useSunburstBreadcrumbItems } from "./sunburst-chart";
export { sunburstCssVars, defaultSunburstColors, opacityForRelativeDepth } from "./sunburst-chart";
export { useSunburstHover, useSunburstStable } from "./sunburst-chart";
export { geometryFor, lerpGeometry, transitionGeometry, arcPath, centroidAngle, geomCentroidAngle, geomCentroidRadius, localProgress, buildSunburstEnterTiming, buildRevealSchedule, segmentRevealFromRingSweep, buildRevealDelays } from "./core/helpers";
// Sankey
export { SankeyChart, SankeyLink, SankeyNode, SankeyTooltip } from "./sankey-chart";
export { SankeyProvider, useSankey } from "./sankey/context";
// Choropleth
export { ChoroplethChart, ChoroplethFeatureComponent, ChoroplethTooltip, ChoroplethGraticule, ChoroplethDotGrid, ChoroplethMarker, ChoroplethBackground, useChoroplethZoom, useChoroplethCamera, useChoropleth, ChoroplethProvider } from "./choropleth-chart";
export { choroplethCssVars, defaultChoroplethColors, pieCssVars, ringCssVars, sankeyCssVars } from "./core/css-vars";

// Sparklines: tiny line, area and bar charts for tables and stat cards (no chart engine: core/sparkline/controller.ts)
export * from "./sparkline";

// ---------------------------------------------------------------------------
// Spatial charts (TanStack Charts' spatial and geo marks, on core/spatial/controller.ts): each family's barrel, its names listed
// ---------------------------------------------------------------------------

export { HexbinCells, HexbinChart, HexbinChartLoading, HexbinGrid, HexbinLegend, HexbinTooltip, HexbinXAxis, HexbinYAxis } from "./hexbin";
export { DensityChart, DensityChartLoading, DensityContours, DensityGrid, DensityLegend, DensityPoints, DensityTooltip, DensityXAxis, DensityYAxis } from "./density";
export { BubbleMapBubbles, BubbleMapChart, BubbleMapChartLoading, BubbleMapGraticule, BubbleMapLand, BubbleMapLegend, BubbleMapTooltip } from "./bubble-map";
export { RouteMapChart, RouteMapChartLoading, RouteMapGraticule, RouteMapLand, RouteMapLegend, RouteMapPlaces, RouteMapRoutes, RouteMapTooltip } from "./route-map";
export { GlobeChart, GlobeChartLoading, GlobeGraticule, GlobeLand, GlobeMarkers, GlobeSphere, GlobeTooltip } from "./globe";
export { VectorFieldArrows, VectorFieldChart, VectorFieldChartLoading, VectorFieldGrid, VectorFieldLegend, VectorFieldTooltip, VectorFieldXAxis, VectorFieldYAxis } from "./vector-field";
export { DateTicker, MarkerTooltipContent, TooltipBox, TooltipContent } from "./kit/tooltip/tooltip-primitives";
export { TooltipDot, TooltipIndicator } from "./kit/tooltip/tooltip-carriers";
// Legend
export { ChartLegend } from "./kit/legend/chart-legend";
// Accessibility: any chart's data as an HTML table (visually hidden, or behind a "View as table" toggle)
export { ChartDataTable } from "./kit/data-table";
export { ChartLegendHoverProvider, useChartLegendHover } from "./kit/legend/legend";
export {
  Legend,
  LegendItemComponent,
  LegendLabel,
  LegendMarker,
  LegendProgress,
  LegendValue,
  legendCssVars,
  useLegend,
  useLegendItem,
} from "./kit/legend/legend-compose";
// Fills: gradients and patterns
export {
  GradientDarkgreenGreen,
  GradientLightgreenGreen,
  GradientOrangeRed,
  GradientPinkBlue,
  GradientPinkRed,
  GradientPurpleOrange,
  GradientPurpleTeal,
  GradientSteelPurple,
  GradientTealBlue,
  LinearGradient,
  RadialGradient,
} from "./kit/gradients";
export { CirclesImpl as PatternCircles } from "./kit/pattern/pattern-circles";
export { PatternHexagons } from "./kit/pattern/pattern-public-hexagons";
export { PatternLines } from "./kit/pattern/pattern-lines-view";
export { WavesImpl as PatternWaves } from "./kit/pattern/pattern-waves";
export { isCirclePattern, isCirclesPattern, patternPresetTileSize, PATTERN_PRESET_IDS, PATTERN_PRESETS, resolvePatternPresetId } from "./core/pattern/pattern-preset-helpers";
export { renderPatternPreset } from "./kit/pattern/pattern-preset-render";
export { PatternPreset, PatternTile } from "./kit/pattern/pattern-preset";
// Centre statistic
export {
  ChartStatFlow,
  chartCenterContainerClassName,
  chartCenterLabelClassName,
  chartCenterValueClassName,
  defaultChartStatFlowFormat,
} from "./chart-stat-flow";
// Loading and entrance
export { LineLoadingSweep, BarLoadingSkeleton } from "./loading-sweep";
export { LineLoadingPulseStroke } from "./line-loading-pulse";
export { ChartLoadingLabel } from "./chart-loading-label";
export { ChartRevealClip } from "./chart-reveal-clip";
export { generateChartSkeletonData } from "./core/loading/generate-chart-skeleton-data";
// Export: a chart as a PNG or a standalone SVG file (core/export/*)
export { ChartExportButton, createChartExporter, useChartExport } from "./export";
// The dense marks' canvas renderer (`renderer={canvasRenderer}` on Line, Area, Scatter and HeatmapCells, core/canvas/): bundled only when imported
export { canvasRenderer } from "./core/canvas/mark-renderer";
// Configuration and lifecycle
export {
  ChartConfigProvider,
  StaticChartPreviewProvider,
  useChartConfig,
  useStaticChartPreview,
} from "./kit/cartesian/chart-config";
export { DEFAULT_CHART_CONFIG } from "./core/cartesian/chart-config";
export {
  DEFAULT_ANIMATION_DURATION_MS,
  DEFAULT_ANIMATION_EASING,
  DEFAULT_CHART_ENTER_TRANSITION,
  DEFAULT_CHART_STATUS,
  DEFAULT_Y_DOMAIN_TWEEN_MS,
  Y_AXIS_DEFAULT_TICK_COUNT,
  Y_AXIS_MAX_TICK_COUNT,
  Y_AXIS_MIN_TICK_COUNT,
  isChartInteractionPhase,
  resolveRestingChartPhase,
  resolveYAxisTickCount,
} from "./core/motion/phase";

// ---------------------------------------------------------------------------
// Hooks and context
// ---------------------------------------------------------------------------

export {
  ChartProvider,
  useChart,
  useChartHover,
  useChartStable,
  useYScale,
} from "./kit/cartesian/chart-context";
export {
  chartCssVars,
  defaultScatterColors,
} from "./core/cartesian/chart-context";

// ---------------------------------------------------------------------------
// Utilities (scales, projections, bklit-ui helper functions)
// ---------------------------------------------------------------------------

export {
  CHART_SCALE_VARS,
  chartScaleCssVars,
} from "./core/css-vars";
export {
  applyYDomainOverride,
  computeYDomainsByAxis,
  getPrimaryYScale,
  isLoadingChromePhase,
  isYDomainTweenPhase,
  mergeYDomainRecords,
  niceYDomain,
  resolveFloatingYDomain,
  shouldTweenYDomain,
} from "./core/cartesian/y-domain-utils";
export { DEFAULT_Y_AXIS_ID } from "./core/cartesian/series";
export { buildProjectionPath, computeProjectionAnchorTangentSlope, buildHorizontalTangentBezierPath, projectionValueExtents, projectionDateExtents } from "./core/projection-utils";
export {
  PROFIT_LOSS_LEGEND_ITEMS,
  PROFIT_LOSS_NEGATIVE_COLOR,
  PROFIT_LOSS_POSITIVE_COLOR,
  PROFIT_LOSS_TOOLTIP_LABEL_FALLBACK,
  profitLossColor,
  resolveProfitLossTooltipLabel,
} from "./core/profit-loss";
export {
  DEFAULT_CHART_LIFECYCLE,
  computeReferenceAreaRect,
  getSeriesMarkerVisualExtent,
  indicatorFadeGradientStops,
  mergeProjectionXDomainMax,
  mergeProjectionYDomain,
  resolveLineLoadingPulseMode,
  resolveTooltipBoxMotion,
  resolveVerticalFadeSides,
  splitProfitLossSegments,
} from "./core/helpers";
export { getSkeletonHeights } from "./core/markup/loading";

// ---------------------------------------------------------------------------
// Distribution charts (core/distribution/), one barrel per family
// ---------------------------------------------------------------------------

// Histogram
export { Histogram, HistogramChart, HistogramChartLoading, HistogramTooltip, HistogramXAxis, HistogramYAxis } from "./histogram";
// BoxPlot
export { BoxPlot, BoxPlotChart, BoxPlotChartLoading, BoxPlotTooltip, BoxPlotXAxis, BoxPlotYAxis } from "./box-plot";
// Violin
export { Violin, ViolinChart, ViolinChartLoading, ViolinTooltip, ViolinXAxis, ViolinYAxis } from "./violin";
// Beeswarm
export { Beeswarm, BeeswarmChart, BeeswarmChartLoading, BeeswarmTooltip, BeeswarmXAxis, BeeswarmYAxis } from "./beeswarm";
// Ecdf
export { Ecdf, EcdfChart, EcdfChartLoading, EcdfTooltip, EcdfXAxis, EcdfYAxis } from "./ecdf";
// Ridgeline
export { Ridgeline, RidgelineChart, RidgelineChartLoading, RidgelineTooltip, RidgelineXAxis, RidgelineYAxis } from "./ridgeline";
// The plot families (core/plot): one barrel each.
export * from "./gantt";
export * from "./slope";
export * from "./bump";
export * from "./ribbon";
export * from "./error-bar";
export * from "./dumbbell";
export * from "./lollipop";
export * from "./waterfall";
