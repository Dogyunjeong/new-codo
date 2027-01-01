/**
 * The partner apps whose users share steps in Ziririt through the SDK. Only the partner
 * service writes it on a post; firestore.rules keep apps from setting or changing it.
 */
export const POST_SOURCES = ['woojoolearn'] as const;

export type PostSource = (typeof POST_SOURCES)[number];
