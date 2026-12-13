import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "button outline-none select-none [&_img]:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "button-primary",
        outline: "button-outline",
        secondary: "button-outline",
        ghost: "button-ghost",
        danger: "button-danger",
        destructive: "button-danger-outline",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "",
        sm: "button-small",
        xs: "button-small",
        lg: "",
        icon: "button-icon",
        "icon-xs": "button-icon button-small",
        "icon-sm": "button-icon button-small",
        "icon-lg": "button-icon",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
