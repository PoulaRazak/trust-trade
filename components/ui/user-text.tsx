/** Wraps user-supplied text so mixed-direction content displays correctly, unchanged. */
export function UserText({ children }: { children: string }) {
  return <bdi dir="auto">{children}</bdi>;
}
