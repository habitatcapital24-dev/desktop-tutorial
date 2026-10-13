-- =============================================================================
-- HÁBITAT CAPITAL — Migración 4: almacenamiento de archivos
--
-- Buckets PRIVADOS. Los archivos se entregan con URLs firmadas de corta
-- duración, siempre después de validar permisos.
--
-- Estructura de rutas en 'documentos':
--   solicitudes/{application_id}/{uuid}.{ext}
--   inversionistas/{investor_id}/{uuid}.{ext}
--   operaciones/{operation_id}/{uuid}.{ext}
-- Estructura en 'oportunidades' (solo fotos autorizadas para publicación):
--   {opportunity_id}/{uuid}.{ext}
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('documentos', 'documentos', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']),
  ('oportunidades', 'oportunidades', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Bucket 'documentos'
-- ---------------------------------------------------------------------------
create policy documentos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'documentos' and (
      public.has_permission('documents.read')
      or ((storage.foldername(name))[1] = 'solicitudes'
          and public.owns_application(public.try_uuid((storage.foldername(name))[2])))
      or ((storage.foldername(name))[1] = 'inversionistas'
          and public.try_uuid((storage.foldername(name))[2]) = public.current_investor_id())
    )
  );

create policy documentos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documentos' and (
      public.has_permission('documents.review')
      or ((storage.foldername(name))[1] = 'solicitudes'
          and public.owns_application(public.try_uuid((storage.foldername(name))[2])))
      or ((storage.foldername(name))[1] = 'inversionistas'
          and public.try_uuid((storage.foldername(name))[2]) = public.current_investor_id())
    )
  );

-- El propietario solo puede borrar archivos de solicitudes en borrador.
create policy documentos_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'documentos'
    and (storage.foldername(name))[1] = 'solicitudes'
    and exists (
      select 1 from public.applications a
      where a.id = public.try_uuid((storage.foldername(name))[2])
        and a.status = 'borrador'
        and a.owner_id = public.current_owner_id()
    )
  );

-- ---------------------------------------------------------------------------
-- Bucket 'oportunidades'
-- ---------------------------------------------------------------------------
create policy oportunidades_select on storage.objects for select to authenticated
  using (
    bucket_id = 'oportunidades' and (
      public.has_permission('opportunities.read')
      or public.has_permission('opportunities.manage')
      or (public.is_approved_investor() and exists (
            select 1 from public.opportunities o
            where o.id = public.try_uuid((storage.foldername(name))[1]) and o.status = 'publicada'))
    )
  );

create policy oportunidades_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'oportunidades' and public.has_permission('opportunities.manage'));

create policy oportunidades_delete on storage.objects for delete to authenticated
  using (bucket_id = 'oportunidades' and public.has_permission('opportunities.manage'));
