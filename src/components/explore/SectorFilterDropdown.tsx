"use client";

import { ChevronDown } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { sectors } from "@/src/data";
import type { SectorFilterId } from "@/src/types/sector";

interface SectorFilterDropdownProps {
    selectedSectorId: SectorFilterId;
    onSectorChange: (sectorId: SectorFilterId) => void;
}

export function SectorFilterDropdown({ selectedSectorId, onSectorChange }: SectorFilterDropdownProps) {
    const selectedSector = sectors.find((sector) => sector.id === selectedSectorId) ?? sectors[0];

    return (
        <Dropdown.Root>
            <Button color="secondary" size="sm" iconTrailing={ChevronDown} className="shrink-0">
                {selectedSector.name}
            </Button>
            <Dropdown.Popover className="w-56">
                <Dropdown.Menu
                    aria-label="Consumer sector"
                    selectionMode="single"
                    selectedKeys={new Set([selectedSectorId])}
                    onSelectionChange={(keys) => {
                        const key = [...keys][0];
                        if (typeof key === "string") {
                            onSectorChange(key as SectorFilterId);
                        }
                    }}
                >
                    {sectors.map((sector) => (
                        <Dropdown.Item key={sector.id} id={sector.id} label={sector.name} />
                    ))}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}
