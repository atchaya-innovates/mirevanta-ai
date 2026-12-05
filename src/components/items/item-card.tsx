import Link from "next/link";
import { Calendar, MapPin, PackageSearch, ArrowRight } from "lucide-react";
import type { UnifiedItem } from "@/types";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export function ItemCard({ item }: { item: UnifiedItem }) {
  return (
    <Card interactive className="flex h-full flex-col overflow-hidden">
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-[#EDE9FE]/70 via-[#E0F2FE]/55 to-[#FFEDD5]/50">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt={item.item_name}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/85 shadow-sm">
              <PackageSearch className="h-6 w-6 text-[#8B5CF6]" />
            </div>
            <span className="text-xs font-medium">{item.category}</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <StatusBadge status={item.type} />
          {item.status !== "active" && <StatusBadge status={item.status} />}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="lavender">{item.category}</Badge>
          <span className="text-xs font-medium text-slate-500">{item.color}</span>
        </div>

        <h3 className="mt-3 line-clamp-1 font-display text-base font-bold text-[#1E293B]">
          {item.item_name}
        </h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
            <span>
              {item.type === "lost" ? "Lost" : "Found"} {formatDate(item.date)}
            </span>
          </div>
        </div>

        <Link href={`/items/${item.type}/${item.id}`} className="mt-4 block">
          <Button variant="secondary" className="w-full justify-between">
            View Details
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}
