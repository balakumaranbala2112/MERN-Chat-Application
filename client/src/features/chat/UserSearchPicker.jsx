import { useEffect, useMemo, useState } from "react";

import { searchUsers } from "../../api/userApi";

function UserSearchPicker({
  excludedUserIds = [],
  onSelect,
  placeholder = "Search users",
  disabled = false,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const [results, setResults] = useState([]);

  const [isSearching, setIsSearching] = useState(false);

  const [error, setError] = useState("");

  const excludedIdSet = useMemo(() => {
    return new Set(
      excludedUserIds.map((userId) => {
        return String(userId);
      }),
    );
  }, [excludedUserIds]);

  useEffect(() => {
    const normalizedSearch = searchTerm.trim();

    if (disabled || normalizedSearch.length < 2) {
      setResults([]);
      setIsSearching(false);

      return undefined;
    }

    let isActive = true;

    const timerId = setTimeout(async () => {
      try {
        setIsSearching(true);
        setError("");

        const users = await searchUsers(normalizedSearch);

        if (!isActive) {
          return;
        }

        const availableUsers = users.filter((user) => {
          return !excludedIdSet.has(String(user._id));
        });

        setResults(availableUsers);
      } catch (requestError) {
        if (!isActive) {
          return;
        }

        setResults([]);

        setError(
          requestError.response?.data?.message || "Could not search users",
        );
      } finally {
        if (isActive) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      isActive = false;
      clearTimeout(timerId);
    };
  }, [searchTerm, excludedIdSet, disabled]);

  function handleSelect(user) {
    onSelect(user);

    setSearchTerm("");
    setResults([]);
    setError("");
  }

  return (
    <div className="user-picker">
      <input
        type="search"
        value={searchTerm}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => {
          setSearchTerm(event.target.value);
        }}
      />

      {searchTerm.trim().length > 0 && searchTerm.trim().length < 2 && (
        <p className="field-hint">Enter at least 2 characters.</p>
      )}

      {isSearching && <p className="field-hint">Searching...</p>}

      {error && <p className="field-error">{error}</p>}

      {results.length > 0 && (
        <div className="user-picker__results">
          {results.map((user) => {
            return (
              <button
                key={user._id}
                type="button"
                className="user-picker__result"
                onClick={() => {
                  handleSelect(user);
                }}
              >
                <span className="avatar">
                  {user.name.charAt(0).toUpperCase()}
                </span>

                <span>
                  <strong>{user.name}</strong>

                  <small>{user.email}</small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default UserSearchPicker;
