import { SponsoredBadge } from '@/components/sponsored-badge';

interface BrandCardProps {
  brand: {
    brand_name: string;
    brand_slug: string;
    logo_url?: string;
    short_description?: string;
    location_city?: string;
    location_state?: string;
    is_verified?: boolean;
    category_name?: string;
  };
  sponsored?: boolean;
}

export function BrandCard({ brand, sponsored }: BrandCardProps) {
  return (
    <div className="card p-4">
      {sponsored && (
        <div className="flex items-center gap-2 mb-3">
          <SponsoredBadge />
          <span className="text-xs font-mono text-muted-foreground">Paid Placement</span>
        </div>
      )}
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-lg bg-border flex-shrink-0 flex items-center justify-center">
          {brand.logo_url ? (
            <img src={brand.logo_url} alt={brand.brand_name} className="w-full h-full object-cover rounded-lg" />
          ) : (
            <span className="text-muted-foreground text-xs">{brand.brand_name.charAt(0)}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold leading-tight">{brand.brand_name}</h3>
          {brand.is_verified && (
            <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-semibold border border-green-200">
              Verified
            </span>
          )}
          {brand.short_description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{brand.short_description}</p>
          )}
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            {brand.location_city && <span>{brand.location_city}</span>}
            {brand.location_state && <span>, {brand.location_state}</span>}
            {brand.category_name && <span>· {brand.category_name}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}