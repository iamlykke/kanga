-- «Другое» used the same «•••» icon as the «Ещё» tile, so in lists it read as a menu button.
-- Give it a tag instead, unless the user already picked another icon for it.
UPDATE `categories` SET `icon` = 'tag-outline' WHERE `is_fallback` = 1 AND `icon` = 'dots-horizontal';
