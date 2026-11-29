import type { ConsumerSectorId } from "./stock";

export type SectorFilterId = "all" | ConsumerSectorId;

export interface Sector {
    id: SectorFilterId;
    name: string;
}
