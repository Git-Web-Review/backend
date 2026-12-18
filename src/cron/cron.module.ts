import { Module } from "@nestjs/common";
import { ReviewsModule } from "../reviews/reviews.module";
import { SettingsModule } from "../settings/settings.module";
import { SnippetsModule } from "../snippets/snippets.module";
import { CronService } from "./cron.service";

@Module({
  imports: [SettingsModule, ReviewsModule, SnippetsModule],
  providers: [CronService],
})
export class CronModule {}
