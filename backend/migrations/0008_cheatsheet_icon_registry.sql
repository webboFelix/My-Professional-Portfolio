UPDATE cheatsheet_disciplines
SET icon = 'linux', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'linux' AND icon = 'terminal';

UPDATE cheatsheet_disciplines
SET icon = 'windows', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'windows' AND icon = 'monitor';

UPDATE cheatsheet_disciplines
SET icon = 'network', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'network-security' AND icon = 'shield';

UPDATE cheatsheet_disciplines
SET icon = 'cloud-cog', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'cloud-security' AND icon = 'lock';

UPDATE cheatsheet_disciplines
SET icon = 'bug', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'penetration-testing' AND icon = 'clipboard-check';

UPDATE cheatsheet_disciplines
SET icon = 'braces', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'api-security' AND icon = 'code';

UPDATE cheatsheet_disciplines
SET icon = 'github-actions', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'devsecops' AND icon = 'shield';

UPDATE cheatsheet_disciplines
SET icon = 'workflow', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'scripting-automation' AND icon = 'terminal';

UPDATE cheatsheet_disciplines
SET icon = 'shield-check', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'soc-blue-team' AND icon = 'activity';

UPDATE cheatsheet_disciplines
SET icon = 'microscope', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'digital-forensics' AND icon = 'search';

UPDATE cheatsheet_disciplines
SET icon = 'shield-alert', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'vulnerability-management' AND icon = 'bug';

UPDATE cheatsheet_disciplines
SET icon = 'key-round', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'cryptography' AND icon = 'lock';

UPDATE cheatsheet_disciplines
SET icon = 'fingerprint', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'iam' AND icon = 'identity';

UPDATE cheatsheet_disciplines
SET icon = 'siren', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'incident-response' AND icon = 'activity';

UPDATE cheatsheet_disciplines
SET icon = 'file-search', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'malware-analysis' AND icon = 'bug';

UPDATE cheatsheet_disciplines
SET icon = 'wifi', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'wireless-security' AND icon = 'wireless';
