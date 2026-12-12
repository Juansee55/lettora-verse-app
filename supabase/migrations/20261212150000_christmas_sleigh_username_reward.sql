-- Free seasonal profile name cosmetic, claimable once through Microrrelatos.
INSERT INTO public.profile_items (
  id, name, description, item_type, rarity, price, image_url, css_value
) VALUES (
  'f7048fd7-c1c5-45eb-97a8-cb74c7d905f8',
  'Trineo Navideño',
  'Tu nombre brilla en rojo, verde y blanco mientras Santa cruza el cielo con su trineo y sus renos.',
  'name_color',
  'legendary',
  0,
  '',
  'christmas-sleigh-name'
)
ON CONFLICT (id) DO NOTHING;
