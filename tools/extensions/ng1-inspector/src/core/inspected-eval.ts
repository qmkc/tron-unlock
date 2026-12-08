export function evalInInspectedWindow<T>(expression: string): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.devtools.inspectedWindow.eval(
      expression,
      (result, exceptionInfo) => {
        // Chrome's own type for `exceptionInfo` isn't marked optional, so don't rely on its
        // bare truthiness — check the specific flags the API actually uses to report failure.
        if (exceptionInfo?.isError || exceptionInfo?.isException) {
          const message =
            exceptionInfo.value ??
            exceptionInfo.description ??
            'Evaluation in the inspected page failed.';
          reject(new Error(String(message)));
          return;
        }
        resolve(result as T);
      },
    );
  });
}
