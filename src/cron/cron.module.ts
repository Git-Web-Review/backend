import { Module } from "@nestjs/common";
import { ReviewsModule } from "../reviews/reviews.module";
import { SettingsModule } from "../settings/settings.module";
import { SnapshotsModule } from "../snapshots/snapshots.module";
import { CronService } from "./cron.service";

@Module({
  imports: [SettingsModule, ReviewsModule, SnapshotsModule],
  providers: [CronService],
})
export class CronModule {}
