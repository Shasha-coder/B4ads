// The Adillu films. Edit this list to change Trending Now, the film pages and Lu's film picker.
export const films = [
  {
    "id": "shop",
    "page": "/films/online-shopping-ad",
    "title": "Adillu Shop",
    "sells": "Online shopping",
    "line": "A shopper rides her cart straight into the phone."
  },
  {
    "id": "cartoon",
    "page": "/films/potato-chips-ad",
    "title": "Adillu Cartoon",
    "sells": "Snack chips",
    "line": "One bite turns an ordinary afternoon into a cartoon."
  },
  {
    "id": "duck",
    "media": "duck-v2",
    "page": "/films/animated-logo-ad",
    "title": "Adillu Duck",
    "sells": "Brand film",
    "line": "A duck kicks over a paint bucket and spells the name."
  },
  {
    "id": "world",
    "page": "/films/protein-powder-ad",
    "title": "Adillu Our World",
    "sells": "Protein + hydration",
    "line": "One scoop opens a golden world of sand, sun and ultra clear protein."
  },
  {
    "id": "hockey",
    "page": "/films/hockey-latte-ad",
    "title": "Adillu Hockey Kick",
    "sells": "Superfood latte",
    "line": "One kick at the TV lands him on the bench, where the team reaches for Adillu."
  }
];

// The /mobile feed: every 16:9 film above plus vertical-only films that have no 16:9 cut or film page.
export const mobileFilms = [
  ...films,
  {
    "id": "cove",
    "poster": "/media/cove-mobile.webp",
    "title": "Adillu Cove",
    "sells": "Zero-sugar orange soda",
    "line": "A hand reaches through the phone and takes the can right out of his hand."
  }
];
