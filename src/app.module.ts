import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { AdminModule } from "./admin/admin.module";
import { AuthModule } from "./auth/auth.module";
import { CommitLogLinkRulesModule } from "./commit-log-link-rules/commit-log-link-rules.module";
import { SnippetLinkRulesModule } from "./snippet-link-rules/snippet-link-rules.module";
import { CronModule } from "./cron/cron.module";
import { GitwebUrlRulesModule } from "./gitweb-url-rules/gitweb-url-rules.module";
import { HealthModule } from "./health/health.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProjectDefaultReviewersModule } from "./project-default-reviewers/project-default-reviewers.module";
import { ProjectOwnersModule } from "./project-owners/project-owners.module";
import { ThrottlingModule } from "./common/throttling/throttling.module";
import { RedisModule } from "./redis/redis.module";
import { ReviewFieldsModule } from "./review-fields/review-fields.module";
import { ReviewsModule } from "./reviews/reviews.module";
import { SnippetsModule } from "./snippets/snippets.module";
import { SettingsModule } from "./settings/settings.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== "production"
            ? {
                target: "pino-pretty",
                options: {
                  colorize: true,
                  singleLine: true,
                  ignore: "pid,hostname,req,res,responseTime",
                },
              }
            : undefined,
        level: process.env.NODE_ENV !== "production" ? "debug" : "info",
        customLogLevel: (_req, res, err) => {
          if (err || (res.statusCode && res.statusCode >= 500)) {
            return "error";
          }

          if (res.statusCode && res.statusCode >= 400) {
            return "warn";
          }

          return "info";
        },
        customSuccessMessage: (req, res) => {
          return `${req.method} ${req.url} ${res.statusCode}`;
        },
        customErrorMessage: (req, res) => {
          return `${req.method} ${req.url} ${res.statusCode}`;
        },
        serializers: {
          req: () => undefined,
          res: () => undefined,
        },
      },
    }),
    ThrottlingModule,
    PrismaModule,
    RedisModule,
    AuthModule,
    CommitLogLinkRulesModule,
    SnippetLinkRulesModule,
    GitwebUrlRulesModule,
    AdminModule,
    UsersModule,
    ReviewFieldsModule,
    ProjectDefaultReviewersModule,
    ProjectOwnersModule,
    ReviewsModule,
    SnippetsModule,
    SettingsModule,
    CronModule,
    NotificationsModule,
    HealthModule,
  ],
})
export class AppModule {}
