import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { SnippetLinkRulesController } from "./snippet-link-rules.controller";
import { SnippetLinkRulesService } from "./snippet-link-rules.service";

@Module({
  imports: [AuthModule],
  controllers: [SnippetLinkRulesController],
  providers: [SnippetLinkRulesService],
})
export class SnippetLinkRulesModule {}
