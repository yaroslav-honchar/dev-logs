"use client";

import { useState } from "react";

import { SingleFlight } from "./single-flight";

// One guard per component instance.
export const useSingleFlight = (): SingleFlight => {
  const [flight] = useState(() => new SingleFlight());

  return flight;
};
