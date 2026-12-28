"use client";

/**
 * Legacy honeycomb decoration. The mature UI uses plain surfaces without
 * hexagonal/octagonal background motifs; call sites can keep mounting this
 * component without rendering any shape.
 */
export function Honeycomb({
  className = "",
  cell = 34,
}: {
  className?: string;
  cell?: number;
}) {
  void className;
  void cell;
  return null;
}
