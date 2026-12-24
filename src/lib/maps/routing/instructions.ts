import type { ManeuverModifier, ManeuverType } from "./types";

export function instructionText(
  type: ManeuverType,
  modifier: ManeuverModifier,
  name?: string,
): string {
  if (type === "depart") return name ? `Head toward ${name}` : "Start walking";
  if (type === "arrive") return "You have arrived";
  if (type === "roundabout") return "Take the roundabout";
  if (type === "merge") return "Merge onto the path";
  if (type === "fork") return modifier.includes("left") ? "Keep left at the fork" : "Keep right at the fork";
  if (type === "end_of_road")
    return modifier.includes("left") ? "Turn left at the end of the road" : "Turn right at the end of the road";

  switch (modifier) {
    case "left":
      return "Turn left";
    case "right":
      return "Turn right";
    case "slight_left":
      return "Slight left";
    case "slight_right":
      return "Slight right";
    case "sharp_left":
      return "Sharp left";
    case "sharp_right":
      return "Sharp right";
    case "uturn":
      return "Make a U-turn";
    case "straight":
      return "Walk straight";
    default:
      return "Continue";
  }
}

export function arrivalText(destinationName?: string) {
  return destinationName ? `Destination ahead: ${destinationName}` : "Destination ahead";
}
