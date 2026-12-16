# Avatar

An easily stylable avatar component.

## Example

```tsx
import { Avatar } from "@werkright/solid-base-ui/avatar";

export default function ExampleAvatar() {
  return (
    <div style={{ display: "flex", gap: "1rem" }}>
      <Avatar.Root class="avatar">
        <Avatar.Image
          src="https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=128&h=128&dpr=2&q=80"
          width="48"
          height="48"
          class="avatar-image"
        />
        <Avatar.Fallback delay={600} class="avatar-fallback">
          LT
        </Avatar.Fallback>
      </Avatar.Root>
      <Avatar.Root class="avatar">LT</Avatar.Root>
    </div>
  );
}
```

```css
.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
  width: 2rem;
  height: 2rem;
  overflow: hidden;
  border-radius: 100%;
  background-color: light-dark(oklch(92.2% 0 0deg), oklch(26.9% 0 0deg));
  color: light-dark(oklch(14.5% 0 0deg), white);
  font-size: 0.875rem;
  line-height: 1;
  user-select: none;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  font-size: 0.875rem;
}
```

## Anatomy

Import the component and assemble its parts.

```tsx
import { Avatar } from "@werkright/solid-base-ui/avatar";

<Avatar.Root>
  <Avatar.Image src="" />
  <Avatar.Fallback>LT</Avatar.Fallback>
</Avatar.Root>;
```

## Optimized and lazy loaded images

By default, `Avatar.Image` preloads `src` (with `srcset`, `sizes`, `crossorigin` and `referrerpolicy`) and renders the image only once it has loaded. This does not compose with image components that serve a different URL than the raw `src`, or with `loading="lazy"`.

Add the `keepMounted` prop to render the image element right away and let it load in place. Only the image that is actually displayed is requested.

```tsx
<Avatar.Root class="avatar">
  <Avatar.Fallback class="avatar-fallback">LT</Avatar.Fallback>
  <Avatar.Image
    keepMounted
    src="/avatar.png"
    loading="lazy"
    width="32"
    height="32"
    alt=""
    class="avatar-image"
  />
</Avatar.Root>
```

### Stacking

With `keepMounted`, the image and the fallback are both present until the image loads. The image is hidden from assistive technology until then, so the fallback provides the accessible name on its own.

Stack the two in the same box and place `Avatar.Image` after `Avatar.Fallback`. Both are positioned, so the later one in the DOM paints on top. The fallback shows through until the image covers it.

A loading image paints nothing, so the fallback shows through on its own. An image that failed to load paints a broken image icon on top of it. Hide the image in either state with the `data-loading` and `data-error` attributes.

```css
.avatar {
  position: relative;
}

.avatar-image,
.avatar-fallback {
  position: absolute;
  inset: 0;
}

.avatar-image[data-loading],
.avatar-image[data-error] {
  visibility: hidden;
}
```

Avoid `display: none` here. An element without a box never intersects the viewport, so `loading="lazy"` would never fetch the image. `visibility` and `opacity` both keep lazy loading working.

### Server rendering

With `keepMounted`, the image is part of the server rendered HTML and starts loading before hydration. So is the fallback, which stays visible until the loading status is known after hydration. An image that finished loading before hydration is detected on mount.

## API reference

Every part also accepts the attributes of the element it renders. `class` and `style` take a value or a function of the part's state. `render` replaces the element with a function `(props, state) => JSX`, a tag name, or a JSX element.

### Root

Displays a user's profile picture, initials, or fallback icon. Renders a `<span>` element. Accepts `class`, `style` and `render`.

```ts
type AvatarRootState = {
  imageLoadingStatus: ImageLoadingStatus;
};
```

### Image

The image to be displayed in the avatar. Renders an `<img>` element.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| onLoadingStatusChange | `(status: ImageLoadingStatus) => void` | | Called when the loading status changes. |
| keepMounted | `boolean` | `false` | Whether the image element stays mounted and loads in place instead of being preloaded. Supports `loading="lazy"` and image components. |
| class | `string \| ((state: Avatar.Image.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Avatar.Image.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Avatar.Image.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

| Attribute | Description |
| :--- | :--- |
| data-loading | Present while the image is loading. Only rendered with `keepMounted`. |
| data-error | Present when the image failed to load. Only rendered with `keepMounted`. |
| data-starting-style | Present when the image begins animating in. |
| data-ending-style | Present when the image is animating out. |

```ts
type AvatarImageState = {
  imageLoadingStatus: ImageLoadingStatus;
  transitionStatus: "starting" | "ending" | undefined;
};
```

### Fallback

Rendered when the image fails to load or when no image is provided. Renders a `<span>` element. It is removed once the image has loaded.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| delay | `number` | `0` | How long to wait before showing the fallback, in milliseconds. |
| class | `string \| ((state: Avatar.Fallback.State) => string \| undefined)` | | CSS class applied to the element, or a function of the state. |
| style | `JSX.CSSProperties \| ((state: Avatar.Fallback.State) => JSX.CSSProperties \| undefined)` | | Style applied to the element, or a function of the state. |
| render | `((props, state: Avatar.Fallback.State) => JSX.Element) \| keyof JSX.IntrinsicElements \| JSX.Element` | | Replaces the element. |

`Avatar.Fallback.State` is the root state.

## Additional types

### ImageLoadingStatus

```ts
type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";
```

The status is `"error"` right away when the image has neither `src` nor `srcset`.

## Differences from Base UI

- `class` replaces `className`.
- `render` also accepts a tag name. The JSX element form only works in the browser, use the function form for server rendered parts.
- Image attributes use their HTML names (`crossorigin`, `referrerpolicy`, `srcset`) as in Solid JSX.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
