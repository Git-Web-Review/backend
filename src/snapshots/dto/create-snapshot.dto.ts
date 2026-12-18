import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, IsUrl, MaxLength } from "class-validator";

/** Exactly one of `gitwebUrl` and `content`. */
export class CreateSnapshotDto {
  @ApiPropertyOptional({
    description:
      "A git-web link: its commit, or the 30 most recent commits of its branch, are read and saved.",
    example: "https://git-web.example.test/project/commit/?id=abc123",
  })
  @IsOptional()
  @IsUrl({
    require_tld: false,
    protocols: ["http", "https", "git"],
    require_protocol: true,
  })
  gitwebUrl?: string;

  @ApiPropertyOptional({
    description:
      "Pasted text: `git show`, `git log -p`, `git format-patch` or `git diff` output.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(5_000_000)
  content?: string;

  @ApiPropertyOptional({
    description: "Title of pasted content. A link takes its commit's title.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  title?: string;
}
