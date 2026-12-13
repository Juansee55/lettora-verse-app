-- Present-System: eventos, regalos, inventario y compras con LettoQ
CREATE TABLE IF NOT EXISTS public.present_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT 'Evento Navideño',
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT false,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.present_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.present_events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  price INTEGER NOT NULL CHECK (price >= 0),
  reward_type TEXT NOT NULL CHECK (reward_type IN ('profile_item', 'badge', 'medal', 'custom')),
  reward_ref UUID,
  editor_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  stock INTEGER CHECK (stock IS NULL OR stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.present_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  present_item_id UUID NOT NULL REFERENCES public.present_items(id) ON DELETE RESTRICT,
  price_paid INTEGER NOT NULL CHECK (price_paid >= 0),
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, present_item_id)
);

CREATE TABLE IF NOT EXISTS public.present_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  present_item_id UUID NOT NULL REFERENCES public.present_items(id) ON DELETE RESTRICT,
  reward_type TEXT NOT NULL,
  reward_ref UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_equipped BOOLEAN NOT NULL DEFAULT false,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, present_item_id)
);

-- El editor de marcos/letras reutiliza profile_items; su escritura queda limitada a admins.
DROP POLICY IF EXISTS "Admins manage profile items" ON public.profile_items;
CREATE POLICY "Admins manage profile items" ON public.profile_items FOR ALL
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_present_events_active ON public.present_events(is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_present_items_event ON public.present_items(event_id, is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_present_inventory_user ON public.present_inventory(user_id, received_at DESC);

ALTER TABLE public.present_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.present_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.present_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.present_inventory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active present events are public" ON public.present_events;
CREATE POLICY "Active present events are public" ON public.present_events FOR SELECT USING (
  is_active = true AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at >= now())
);
CREATE POLICY "Admins manage present events" ON public.present_events FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Active present items are public" ON public.present_items;
CREATE POLICY "Active present items are public" ON public.present_items FOR SELECT USING (
  is_active = true AND EXISTS (SELECT 1 FROM public.present_events e WHERE e.id = event_id AND e.is_active = true)
);
CREATE POLICY "Admins manage present items" ON public.present_items FOR ALL USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Users view own present purchases" ON public.present_purchases FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins view present purchases" ON public.present_purchases FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Users view own present inventory" ON public.present_inventory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Public equipped present inventory" ON public.present_inventory FOR SELECT USING (is_equipped = true);
CREATE POLICY "Users update own present inventory" ON public.present_inventory FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('present-assets', 'present-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public present assets" ON storage.objects;
CREATE POLICY "Public present assets" ON storage.objects FOR SELECT USING (bucket_id = 'present-assets');
DROP POLICY IF EXISTS "Admins upload present assets" ON storage.objects;
CREATE POLICY "Admins upload present assets" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'present-assets' AND public.has_role(auth.uid(), 'admin'::public.app_role)
);
DROP POLICY IF EXISTS "Admins update present assets" ON storage.objects;
CREATE POLICY "Admins update present assets" ON storage.objects FOR UPDATE USING (
  bucket_id = 'present-assets' AND public.has_role(auth.uid(), 'admin'::public.app_role)
);
DROP POLICY IF EXISTS "Admins delete present assets" ON storage.objects;
CREATE POLICY "Admins delete present assets" ON storage.objects FOR DELETE USING (
  bucket_id = 'present-assets' AND public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE OR REPLACE FUNCTION public.purchase_present_item(p_present_item_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_item public.present_items%ROWTYPE;
  v_balance INTEGER;
  v_purchase_id UUID;
BEGIN
  IF v_user IS NULL THEN RETURN jsonb_build_object('success', false, 'message', 'Debes iniciar sesión.'); END IF;

  SELECT i.* INTO v_item
  FROM public.present_items i
  JOIN public.present_events e ON e.id = i.event_id
  WHERE i.id = p_present_item_id
    AND i.is_active = true
    AND e.is_active = true
    AND (e.starts_at IS NULL OR e.starts_at <= now())
    AND (e.ends_at IS NULL OR e.ends_at >= now())
  FOR UPDATE;

  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'Este presente ya no está disponible.'); END IF;
  IF EXISTS (SELECT 1 FROM public.present_purchases WHERE user_id = v_user AND present_item_id = v_item.id) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Ya tienes este presente.');
  END IF;
  IF v_item.stock IS NOT NULL AND v_item.stock <= 0 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Este presente se agotó.');
  END IF;

  UPDATE public.user_coins
  SET balance = balance - v_item.price, updated_at = now()
  WHERE user_id = v_user AND balance >= v_item.price
  RETURNING balance INTO v_balance;

  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'No tienes suficientes LettoQ.'); END IF;

  INSERT INTO public.coin_transactions (user_id, amount, transaction_type, description)
  VALUES (v_user, -v_item.price, 'present_purchase', 'Compra de presente: ' || v_item.name);

  INSERT INTO public.present_purchases (user_id, present_item_id, price_paid)
  VALUES (v_user, v_item.id, v_item.price)
  RETURNING id INTO v_purchase_id;

  INSERT INTO public.present_inventory (user_id, present_item_id, reward_type, reward_ref, metadata)
  VALUES (v_user, v_item.id, v_item.reward_type, v_item.reward_ref, v_item.editor_config);

  IF v_item.reward_type = 'profile_item' AND v_item.reward_ref IS NOT NULL THEN
    INSERT INTO public.user_items (user_id, item_id) VALUES (v_user, v_item.reward_ref) ON CONFLICT (user_id, item_id) DO NOTHING;
  ELSIF v_item.reward_type = 'badge' AND v_item.reward_ref IS NOT NULL THEN
    INSERT INTO public.user_equipped_badges (user_id, badge_id) VALUES (v_user, v_item.reward_ref) ON CONFLICT (user_id, badge_id) DO NOTHING;
  END IF;

  IF v_item.stock IS NOT NULL THEN
    UPDATE public.present_items SET stock = stock - 1, updated_at = now() WHERE id = v_item.id;
  END IF;

  RETURN jsonb_build_object('success', true, 'message', '¡Presente abierto! El premio está en tu inventario.', 'purchase_id', v_purchase_id, 'new_balance', v_balance);
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('success', false, 'message', 'Este presente ya fue adquirido.');
END;
$$;

GRANT EXECUTE ON FUNCTION public.purchase_present_item(UUID) TO authenticated;
