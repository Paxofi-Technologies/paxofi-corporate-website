-- Two services Paxofi already offers but the website did not list (decision D-036).
-- Safe to import more than once: INSERT IGNORE keeps any edit made in the staff area,
-- and does nothing if staff already added a service with the same address (slug).

INSERT IGNORE INTO services (id, slug, name, icon, summary, sort_order, lifecycle_state, published_at) VALUES
    ('3c9e2d1b-8a7f-4e6d-8c5b-2a1f0e9d8c07', 'mobile-app-development', 'Mobile App Development', 'smartphone', 'Android and iOS apps designed, built, tested and released to the app stores, then supported as your users grow.', 15, 'published', '2026-12-26 00:00:00'),
    ('3c9e2d1b-8a7f-4e6d-8c5b-2a1f0e9d8c08', 'it-consultation', 'IT Consultation', 'briefcase', 'Practical advice on systems, software, security and budgets, so you choose the right technology before you commit to it.', 35, 'published', '2026-12-26 00:00:00');
