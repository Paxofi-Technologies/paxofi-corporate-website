<?php

declare(strict_types=1);

namespace Paxofi\CorporateWebsite\Tests\Unit\Application;

use Paxofi\CorporateWebsite\Database\Migrator;
use Paxofi\CorporateWebsite\Database\PortableSql;
use PHPUnit\Framework\TestCase;

final class MigrationStatementsTest extends TestCase
{
    public function testSplitsOnSemicolonsOutsideQuotesAndComments(): void
    {
        $sql = <<<'SQL'
            -- leading comment; with a semicolon
            CREATE TABLE a (id INT); /* block; comment */
            INSERT INTO a VALUES ('x;y'), ("it\'s; fine");
            SELECT `odd;name` FROM a
            SQL;

        self::assertSame([
            'CREATE TABLE a (id INT)',
            "INSERT INTO a VALUES ('x;y'), (\"it\\'s; fine\")",
            'SELECT `odd;name` FROM a',
        ], Migrator::statements($sql));
    }

    public function testEveryShippedMigrationParses(): void
    {
        foreach (glob(dirname(__DIR__, 4) . '/database/[0-9][0-9][0-9]_*.sql') ?: [] as $file) {
            self::assertNotEmpty(Migrator::statements((string) file_get_contents($file)), basename($file));
        }
    }

    /** MySQL has IF [NOT] EXISTS only for whole tables; anywhere else it is error 1064. */
    public function testEveryShippedMigrationIsRewrittenForMySql(): void
    {
        foreach (glob(dirname(__DIR__, 4) . '/database/[0-9][0-9][0-9]_*.sql') ?: [] as $file) {
            foreach (Migrator::statements(PortableSql::rewrite((string) file_get_contents($file))) as $statement) {
                $other = (string) preg_replace('/^(CREATE TABLE IF NOT EXISTS|DROP TABLE IF EXISTS)/i', '', $statement);
                self::assertDoesNotMatchRegularExpression('/\bIF\s+(NOT\s+)?EXISTS\b/i', $other, basename($file));
            }
        }
    }

    public function testRewriteKeepsEachClauseAndItsOrder(): void
    {
        $sql = PortableSql::rewrite("ALTER TABLE media\n    ADD COLUMN IF NOT EXISTS kind VARCHAR(20) DEFAULT 'a,b' AFTER id,\n    ADD INDEX IF NOT EXISTS idx_kind (kind, id),\n    MODIFY id CHAR(36);\nSELECT 1;");

        self::assertStringContainsString("'ALTER TABLE media ADD COLUMN kind VARCHAR(20) DEFAULT ''a,b'' AFTER id'", $sql);
        self::assertStringContainsString("'ALTER TABLE media ADD INDEX idx_kind (kind, id)'", $sql);
        self::assertStringContainsString("COLUMN_NAME = 'kind') = 0", $sql);
        self::assertStringContainsString("INDEX_NAME = 'idx_kind') = 0", $sql);
        self::assertStringEndsWith("ALTER TABLE media MODIFY id CHAR(36);\nSELECT 1;", $sql);
    }

    public function testRewriteRefusesAClauseItDoesNotKnow(): void
    {
        $this->expectException(\RuntimeException::class);
        PortableSql::rewrite('ALTER TABLE a DROP COLUMN IF EXISTS b;');
    }
}
