import {
    App,
    PluginSettingTab,
    Setting,
    TextComponent,
    ToggleComponent,
    ButtonComponent,
    DropdownComponent
} from "obsidian";
import TimeTrackerStatisticsPlugin from "./main";
import { Category } from "./settings";
import { getCategoryTarget } from "./statistics";
import { HOLIDAY_REGIONS } from "./holidays";

interface SafeSetting {
    setClass(cls: string): SafeSetting;
    setName(name: string): SafeSetting;
    setDesc(desc: string): SafeSetting;
    setHeading(): SafeSetting;
    addText(cb: (text: TextComponent) => void): SafeSetting;
    addButton(cb: (button: ButtonComponent) => void): SafeSetting;
    addDropdown(cb: (dropdown: DropdownComponent) => void): SafeSetting;
    addToggle(cb: (toggle: ToggleComponent) => void): SafeSetting;
}

interface SettingConstructor {
    new(containerEl: HTMLElement): SafeSetting;
}

const SafeSettingClass = Setting as unknown as SettingConstructor;

export class TimeTrackerStatisticsSettingsTab extends PluginSettingTab {
    plugin: TimeTrackerStatisticsPlugin;

    constructor(app: App, plugin: TimeTrackerStatisticsPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const container = this.containerEl;
        container.innerHTML = "";

        new SafeSettingClass(container)
            .setName("Configuration")
            .setHeading();

        this.plugin.settings.categories.forEach(
            (category: Category, index: number) => {
                new SafeSettingClass(container)
                    .setClass("stt-category-setting")
                    .addText((text: TextComponent) => {
                        text.setPlaceholder("Category name")
                            .setValue(category.name)
                            .onChange(async (value: string) => {
                                this.renameFillTarget(category.name, value);
                                category.name = value;
                                await this.plugin.saveSettings();
                            });
                    })
                    .addText((text: TextComponent) => {
                        text.setPlaceholder("Tags (comma-separated)")
                            .setValue(category.tags.join(", "))
                            .onChange(async (value: string) => {
                                category.tags = value
                                    .split(",")
                                    .map((tag: string) => tag.trim())
                                    .filter((tag: string) => tag.length > 0);
                                await this.plugin.saveSettings();
                            });
                    })
                    .addText((text: TextComponent) => {
                        text.setPlaceholder("Target time")
                            .setValue(category.target)
                            .onChange(async (value: string) => {
                                category.target = value ? value : "00:00:00";
                                await this.plugin.saveSettings();
                            });
                    })
                    .addDropdown((dropdown: DropdownComponent) => {
                        dropdown
                            .addOption('day', 'Per day')
                            .addOption('week', 'Per week')
                            .setValue(category.targetPeriod ?? 'day')
                            .onChange(async (value: string) => {
                                category.targetPeriod =
                                    value === 'week' ? 'week' : 'day';
                                await this.plugin.saveSettings();
                            });
                    })
                    .addButton((button: ButtonComponent) => {
                        button.setButtonText("Remove")
                            .onClick(async () => {
                                this.plugin.settings.categories
                                    .splice(index, 1);
                                this.renameFillTarget(category.name, null);
                                await this.plugin.saveSettings();
                                this.display();
                            });
                    });
            }
        );

        new SafeSettingClass(container)
            .addButton((button: ButtonComponent) => {
                button.setButtonText("Add new category")
                    .onClick(async () => {
                        this.plugin.settings.categories.push({
                            name: "",
                            tags: [],
                            target: "00:00:00"
                        });
                        await this.plugin.saveSettings();
                        this.display();
                    });
            });

        new SafeSettingClass(container)
            .setName('Target rules')
            .setDesc('Lets the time of one category fill the target of ' +
                'other categories. Turning this off ignores the rules ' +
                'without deleting them.')
            .addToggle((toggle: ToggleComponent) => {
                toggle.setValue(this.plugin.settings.targetRules)
                    .onChange(async (value: boolean) => {
                        this.plugin.settings.targetRules = value;
                        await this.plugin.saveSettings();
                        this.display();
                    });
            });

        if (this.plugin.settings.targetRules) {
            this.displayTargetRules(container);
        }

        this.displayEntryTags(container);

        new SafeSettingClass(container)
            .setName('Daily target period')
            .setDesc('What the remaining time, overtime and deviation of a ' +
                'single day are based on: that day only, or the week so ' +
                'far, from the first day of the week up to that day.')
            .addDropdown((dropdown: DropdownComponent) => {
                dropdown
                    .addOption('day', 'Day')
                    .addOption('week', 'Week so far')
                    .setValue(this.plugin.settings.targetPeriod)
                    .onChange(async (value: string) => {
                        this.plugin.settings.targetPeriod =
                            value === 'week' ? 'week' : 'day';
                        await this.plugin.saveSettings();
                    });
            });

        new SafeSettingClass(container)
            .setName('First day of week')
            .setDesc('Set the first day of the week for calculations.')
            .addDropdown((dropdown: DropdownComponent) => {
                dropdown
                    .addOption('0', 'Sunday')
                    .addOption('1', 'Monday')
                    .setValue(String(this.plugin.settings.firstDayOfWeek))
                    .onChange(async (value: string) => {
                        this.plugin.settings.firstDayOfWeek = Number(value);
                        await this.plugin.saveSettings();
                    });
            });

        new SafeSettingClass(container)
            .setName('Monthly notes folder')
            .setDesc('Folder where new monthly notes (e.g. 2026-10.md) are ' +
                'created when you mark days off in the dashboard. Existing ' +
                'monthly notes are found anywhere in the vault.')
            .addText((text: TextComponent) => {
                text.setPlaceholder("Vault root")
                    .setValue(this.plugin.settings.monthlyNotesFolder)
                    .onChange(async (value: string) => {
                        this.plugin.settings.monthlyNotesFolder = value.trim();
                        await this.plugin.saveSettings();
                    });
            });

        new SafeSettingClass(container)
            .setName('Public holidays')
            .setDesc('Region whose public holidays the year planner can ' +
                'mark as days off.')
            .addDropdown((dropdown: DropdownComponent) => {
                for (const { id, label } of HOLIDAY_REGIONS) {
                    dropdown.addOption(id, label);
                }
                dropdown.setValue(this.plugin.settings.holidayRegion)
                    .onChange(async (value: string) => {
                        this.plugin.settings.holidayRegion = value;
                        await this.plugin.saveSettings();
                    });
            });

        new SafeSettingClass(container)
            .setName('Vacation days per year')
            .setDesc('Your yearly vacation allowance. The year planner and ' +
                'the year view show how many days are left. Leave empty to ' +
                'hide it.')
            .addText((text: TextComponent) => {
                const days = this.plugin.settings.vacationDaysPerYear;
                text.setPlaceholder("30")
                    .setValue(days > 0 ? String(days) : "")
                    .onChange(async (value: string) => {
                        const parsed = Number(value.trim().replace(",", "."));
                        this.plugin.settings.vacationDaysPerYear =
                            Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
                        await this.plugin.saveSettings();
                    });
            });

        new SafeSettingClass(container)
            .setName('Carry over vacation days')
            .setDesc('Adds the vacation days left at the end of a year to ' +
                'the allowance of the next year. Days used beyond the ' +
                'allowance reduce it.')
            .addToggle((toggle: ToggleComponent) => {
                toggle.setValue(this.plugin.settings.vacationCarryOver)
                    .onChange(async (value: boolean) => {
                        const settings = this.plugin.settings;
                        settings.vacationCarryOver = value;
                        if (value && settings.vacationFirstYear <= 0) {
                            settings.vacationFirstYear = new Date().getFullYear();
                        }
                        await this.plugin.saveSettings();
                        this.display();
                    });
            });

        if (this.plugin.settings.vacationCarryOver) {
            this.displayVacationCarryOver(container);
        }

        new SafeSettingClass(container)
            .setName('Show charts in notes')
            .setDesc('Adds the dashboard charts below the tables of the ' +
                'statistics code blocks. Refresh a block to apply.')
            .addToggle((toggle: ToggleComponent) => {
                toggle.setValue(this.plugin.settings.showChartsInNotes)
                    .onChange(async (value: boolean) => {
                        this.plugin.settings.showChartsInNotes = value;
                        await this.plugin.saveSettings();
                    });
            });
    }

    private displayVacationCarryOver(container: HTMLElement): void {
        const settings = this.plugin.settings;
        new SafeSettingClass(container)
            .setName('First year counted')
            .setDesc('The carry-over starts in this year. Earlier years are ' +
                'not counted.')
            .addText((text: TextComponent) => {
                text.setPlaceholder(String(new Date().getFullYear()))
                    .setValue(String(settings.vacationFirstYear))
                    .onChange(async (value: string) => {
                        const year = Number(value.trim());
                        if (!Number.isInteger(year) || year < 1900) return;
                        settings.vacationFirstYear = year;
                        await this.plugin.saveSettings();
                    });
            });

        new SafeSettingClass(container)
            .setName('Days carried into the first year')
            .setDesc('Vacation days left from before the first year ' +
                'counted. Negative if more days were taken.')
            .addText((text: TextComponent) => {
                text.setPlaceholder("0")
                    .setValue(settings.vacationCarriedIntoFirstYear
                        ? String(settings.vacationCarriedIntoFirstYear) : "")
                    .onChange(async (value: string) => {
                        const days = Number(value.trim().replace(",", "."));
                        settings.vacationCarriedIntoFirstYear =
                            Number.isFinite(days) ? days : 0;
                        await this.plugin.saveSettings();
                    });
            });
    }

    /** Categories from entry names, and what follows from them if on. */
    private displayEntryTags(container: HTMLElement): void {
        const settings = this.plugin.settings;
        new SafeSettingClass(container)
            .setName('Categories from entry names')
            .setDesc('Lets the tags in the name of an entry decide its ' +
                'categories, before the tags of its note. An entry with ' +
                'several counts in full for each, and once in the total. ' +
                'Changes past periods and the accumulated deviation too, ' +
                'where names hold such tags; turning this off brings the ' +
                'earlier figures back.')
            .addToggle((toggle: ToggleComponent) => {
                toggle.setValue(settings.entryTags)
                    .onChange(async (value: boolean) => {
                        settings.entryTags = value;
                        await this.plugin.saveSettings();
                        this.display();
                    });
            });
        if (!settings.entryTags) return;

        new SafeSettingClass(container)
            .setName('Shared time in charts')
            .setDesc('How the bars and the distribution show an entry with ' +
                'several categories, since they add up to the total.')
            .addDropdown((dropdown: DropdownComponent) => {
                dropdown
                    .addOption('own', 'As a part of its own')
                    .addOption('first', 'Under its first category')
                    .setValue(settings.sharedTime)
                    .onChange(async (value: string) => {
                        settings.sharedTime =
                            value === 'first' ? 'first' : 'own';
                        await this.plugin.saveSettings();
                    });
            });

        new SafeSettingClass(container)
            .setName('Hide tags in entry names')
            .setDesc('Shows the names of entries without their tags in the ' +
                'reports. The trackers stay as they are.')
            .addToggle((toggle: ToggleComponent) => {
                toggle.setValue(settings.hideEntryTags)
                    .onChange(async (value: boolean) => {
                        settings.hideEntryTags = value;
                        await this.plugin.saveSettings();
                    });
            });
    }

    /**
     * One row per category to choose the categories with a target whose
     * remaining target it fills before its own.
     */
    private displayTargetRules(container: HTMLElement): void {
        const categories = this.plugin.settings.categories
            .filter(category => category.name);
        const targetCategories = categories
            .filter(category => getCategoryTarget(category) > 0);

        if (targetCategories.length === 0 || categories.length < 2) {
            new SafeSettingClass(container)
                .setDesc('Target rules need at least two categories, ' +
                    'one of them with a target.');
            return;
        }

        for (const category of categories) {
            const fills = category.fills ?? [];
            const hasTarget = getCategoryTarget(category) > 0;
            const options = targetCategories.filter(other =>
                other !== category && !fills.includes(other.name));
            if (fills.length === 0 && options.length === 0) continue;

            const setting = new SafeSettingClass(container)
                .setName(`${category.name} fills`)
                .setDesc(this.getFillDescription(category.name, fills,
                    hasTarget));

            for (const name of fills) {
                setting.addButton((button: ButtonComponent) => {
                    button.setButtonText(`${name} ×`)
                        .setTooltip(`Stop filling ${name}`)
                        .onClick(async () => {
                            category.fills = fills.filter(n => n !== name);
                            await this.plugin.saveSettings();
                            this.display();
                        });
                });
            }

            if (options.length === 0) continue;
            setting.addDropdown((dropdown: DropdownComponent) => {
                dropdown.addOption("", "Add category…");
                for (const other of options) {
                    dropdown.addOption(other.name, other.name);
                }
                dropdown.onChange(async (value: string) => {
                    if (!value) return;
                    category.fills = [...fills, value];
                    await this.plugin.saveSettings();
                    this.display();
                });
            });
        }
    }

    private getFillDescription(
        name: string,
        fills: string[],
        hasTarget: boolean
    ): string {
        if (fills.length === 0) {
            return hasTarget
                ? `Time of ${name} only counts for itself.`
                : `${name} has no target and counts as other time.`;
        }
        return `Time of ${name} first fills the remaining target of ` +
            `${fills.join(", then ")}. ` +
            (hasTarget
                ? `Only the time left counts for ${name} itself.`
                : `${name} counts as work; the time left is overtime.`);
    }

    private renameFillTarget(oldName: string, newName: string | null): void {
        if (oldName === newName) return;
        for (const category of this.plugin.settings.categories) {
            if (!category.fills) continue;
            category.fills = category.fills.flatMap(name =>
                name !== oldName ? [name] : newName !== null ? [newName] : []);
        }
    }
}
