<?php

declare(strict_types=1);

namespace Paxofi\CorporateWebsite\Database;

use RuntimeException;

/**
 * Lets the migrations run on MySQL as well as MariaDB.
 *
 * The files use MariaDB's `ALTER TABLE … ADD COLUMN IF NOT EXISTS` (also for
 * indexes and foreign keys), which MySQL rejects with error 1064. Applied
 * migrations are never edited, so they are rewritten when they are run or
 * packaged: each such clause looks in information_schema first and then runs a
 * plain ALTER TABLE, or nothing. Both servers accept the result, and it stays
 * safe to import twice.
 */
final class PortableSql
{
    public static function rewrite(string $sql): string
    {
        $result = preg_replace_callback(
            '/^ALTER TABLE\s+`?(\w+)`?\s+([^;]*\bIF\s+(?:NOT\s+)?EXISTS\b[^;]*);/mi',
            static fn (array $match): string => implode("\n", array_map(
                static fn (string $clause): string => self::guarded($match[1], $clause),
                self::clauses($match[2]),
            )),
            $sql,
        );

        return $result ?? throw new RuntimeException('A migration could not be rewritten: ' . preg_last_error_msg());
    }

    private static function guarded(string $table, string $clause): string
    {
        $rules = [
            // pattern, clause without the condition, information_schema table, name column, run when found
            ['/^ADD COLUMN IF NOT EXISTS (\w+)/i', 'ADD COLUMN $1', 'COLUMNS', 'COLUMN_NAME', false],
            ['/^ADD (UNIQUE )?(?:INDEX|KEY) IF NOT EXISTS (\w+)/i', 'ADD $1INDEX $2', 'STATISTICS', 'INDEX_NAME', false],
            ['/^ADD CONSTRAINT (\w+) FOREIGN KEY IF NOT EXISTS/i', 'ADD CONSTRAINT $1 FOREIGN KEY', 'TABLE_CONSTRAINTS', 'CONSTRAINT_NAME', false],
            ['/^DROP FOREIGN KEY IF EXISTS (\w+)/i', 'DROP FOREIGN KEY $1', 'TABLE_CONSTRAINTS', 'CONSTRAINT_NAME', true],
        ];

        foreach ($rules as [$pattern, $plain, $source, $column, $whenFound]) {
            if (preg_match($pattern, $clause, $match) !== 1) {
                continue;
            }
            $name = $match[count($match) - 1];
            $statement = str_replace("'", "''", "ALTER TABLE {$table} " . preg_replace($pattern, $plain, $clause));

            return "SET @paxofi_step = IF((SELECT COUNT(*) FROM information_schema.{$source}"
                . " WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{$table}' AND {$column} = '{$name}') "
                . ($whenFound ? '> 0' : '= 0') . ",\n    '{$statement}', 'DO 0');\n"
                . 'PREPARE paxofi_step FROM @paxofi_step; EXECUTE paxofi_step; DEALLOCATE PREPARE paxofi_step;';
        }

        if (preg_match('/\bIF\s+(NOT\s+)?EXISTS\b/i', $clause) === 1) {
            throw new RuntimeException("PortableSql does not know this clause on {$table}: {$clause}");
        }

        return "ALTER TABLE {$table} {$clause};";
    }

    /** @return list<string> the comma-separated clauses, ignoring commas in brackets and quotes */
    private static function clauses(string $body): array
    {
        $clauses = [];
        $current = '';
        $depth = 0;
        $quoted = false;
        foreach (str_split((string) preg_replace('/\s+/', ' ', $body)) as $char) {
            if ($char === "'") {
                $quoted = !$quoted;
            } elseif (!$quoted) {
                $depth += ($char === '(' ? 1 : 0) - ($char === ')' ? 1 : 0);
                if ($char === ',' && $depth === 0) {
                    $clauses[] = trim($current);
                    $current = '';
                    continue;
                }
            }
            $current .= $char;
        }
        $clauses[] = trim($current);

        return $clauses;
    }
}
