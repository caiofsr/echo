import type { ImgHTMLAttributes } from "react";

/**
 * Echo's soft isometric icons. The editable, validated SVG sources live in
 * `public/icons`: `<name>.svg` is the illustrated version and `<name>-sm.svg`
 * the simplified companion for small sizes.
 */
export const iconNames = [
  "board",
  "check",
  "chevron-down",
  "clients",
  "directory",
  "drag-handle",
  "edit",
  "hide",
  "hours",
  "invoices",
  "loading",
  "login",
  "logout",
  "play",
  "settings",
  "show",
  "stop",
  "timer",
  "trash",
] as const;

export type IconName = (typeof iconNames)[number];

/** Below this size the illustrated version loses its details. */
const SMALL_ICON_LIMIT = 28;

export function iconSource(name: IconName, size: number) {
  return `/icons/${name}${size <= SMALL_ICON_LIMIT ? "-sm" : ""}.svg`;
}

export type EchoIconProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "alt" | "width" | "height"
> & {
  name: IconName;
  size?: number;
  /** Accessible name. Without it the icon is decorative. */
  title?: string;
};

export function EchoIcon({
  name,
  size = 20,
  title,
  className,
  ...props
}: EchoIconProps) {
  return (
    <img
      {...props}
      className={className ? `echo-icon ${className}` : "echo-icon"}
      src={iconSource(name, size)}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      width={size}
      height={size}
      draggable={false}
      decoding="async"
    />
  );
}
